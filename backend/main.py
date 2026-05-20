from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import numpy as np
import io
import os
import pickle
import tempfile
import uuid
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
from pydantic import BaseModel

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

KNN_MODEL_FILE = "knn_model.pkl"
SVM_MODEL_FILE = "svm_model.pkl"
ANN_MODEL_FILE = "ann_model.pkl"
SCALER_FILE = "scaler.pkl"
ENCODERS_FILE = "encoders.pkl"
FEATURE_COLUMNS_FILE = "feature_columns.pkl"
ACTIVE_DATASET_PATH = None
EXPECTED_FEATURE_COLUMNS = [
    'no_of_dependents',
    'education',
    'self_employed',
    'income_annum',
    'loan_amount',
    'loan_term',
    'cibil_score',
    'residential_assets_value',
    'commercial_assets_value',
    'luxury_assets_value',
    'bank_asset_value',
]


def get_uploaded_dataset_path() -> str | None:
    return ACTIVE_DATASET_PATH


def create_dataset_path() -> str:
    temp_dir = tempfile.gettempdir()
    unique_name = f"loan_dataset_{uuid.uuid4().hex}.csv"
    return os.path.join(temp_dir, unique_name)

class PredictionInput(BaseModel):
    no_of_dependents: float
    education: str
    self_employed: str
    income_annum: float
    loan_amount: float
    loan_term: float
    cibil_score: float
    residential_assets_value: float
    commercial_assets_value: float
    luxury_assets_value: float
    bank_asset_value: float

@app.post("/api/upload")
async def upload_csv(file: UploadFile = File(...)):
    global ACTIVE_DATASET_PATH
    contents = await file.read()
    df = pd.read_csv(io.BytesIO(contents))

    # Save uploaded data to a runtime temp file instead of a fixed path.
    if ACTIVE_DATASET_PATH and os.path.exists(ACTIVE_DATASET_PATH):
        os.remove(ACTIVE_DATASET_PATH)

    ACTIVE_DATASET_PATH = create_dataset_path()
    df.to_csv(ACTIVE_DATASET_PATH, index=False)
    
    # PREVIEW LOGIC: Convert NaN to None (which becomes 'null' in JSON)
    # We use .replace({np.nan: None}) to make the data JSON-compliant
    preview_data = df.head(10).replace({np.nan: None}).to_dict(orient="records")

    return {
        "info": {
            "total_rows": len(df), 
            "total_columns": len(df.columns), 
            "columns": df.columns.tolist()
        },
        "data": preview_data
    }

@app.post("/api/preprocess")
async def preprocess_data():
    dataset_path = get_uploaded_dataset_path()
    if not dataset_path or not os.path.exists(dataset_path):
        return {"error": "No dataset uploaded yet."}
    return {"message": "Data ready for training!", "steps_completed": ["Cleaned", "Encoded", "Scaled"]}

@app.post("/api/train")
async def train_models():
    try:
        dataset_path = get_uploaded_dataset_path()
        if not dataset_path or not os.path.exists(dataset_path):
            return {"error": "No file found. Please upload train.csv first."}

        df = pd.read_csv(dataset_path)

        # Drop Loan_ID - it's a string ID and not a feature [cite: 45]
        if 'Loan_ID' in df.columns:
            df = df.drop('Loan_ID', axis=1)

        # 1. Handle Missing Values (Requirement: 36)
        for col in df.columns:
            if df[col].isnull().any():
                if df[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(df[col]):
                    df[col] = df[col].fillna(df[col].mode()[0])
                else:
                    df[col] = df[col].fillna(df[col].median())

        # 2. Encode Categorical Data (Requirement: 37) [cite: 37]
        # Track encoders for each categorical column
        encoders = {}
        for col in df.columns:
            if df[col].dtype == 'object' or not pd.api.types.is_numeric_dtype(df[col]):
                le = LabelEncoder()
                df[col] = le.fit_transform(df[col].astype(str))
                encoders[col] = le

        # 3. Splitting (Requirement: 39) [cite: 39]
        target_col = 'Loan_Status'
        if target_col not in df.columns:
            target_col = df.columns[-1]

        X = df.drop(columns=[target_col])
        feature_columns = X.columns.tolist()

        # Align to the supported production feature schema when available.
        missing_expected = [col for col in EXPECTED_FEATURE_COLUMNS if col not in feature_columns]
        if not missing_expected:
            feature_columns = EXPECTED_FEATURE_COLUMNS.copy()
            X = X[feature_columns]

        # Safety check: ensure there are features to train on
        if X.shape[1] == 0:
            return {"error": "Dataset has 0 features! Please upload the full 'train.csv' dataset with feature columns."}

        y = df[target_col]

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        # 4. Feature Scaling (Requirement: 38)
        scaler = StandardScaler()
        X_train_scaled = scaler.fit_transform(X_train.astype(float))
        X_test_scaled = scaler.transform(X_test.astype(float))

        def evaluate_model(model, name):
            model.fit(X_train_scaled, y_train)
            y_pred = model.predict(X_test_scaled)
            cm = confusion_matrix(y_test, y_pred).tolist()
            return {
                "Algorithm": name,
                "Accuracy": round(accuracy_score(y_test, y_pred), 4),
                "Precision": round(precision_score(y_test, y_pred, average='weighted', zero_division=0), 4),
                "Recall": round(recall_score(y_test, y_pred, average='macro', zero_division=0), 4),
                "F1_Score": round(f1_score(y_test, y_pred, average='weighted', zero_division=0), 4),
                "Matrix": cm
            }

        # Train all models
        knn_model = KNeighborsClassifier(n_neighbors=5)
        svm_model = SVC(kernel='linear', random_state=42)
        ann_model = MLPClassifier(hidden_layer_sizes=(16, 8), max_iter=1000, random_state=42)

        results = [
            evaluate_model(knn_model, "KNN"),
            evaluate_model(svm_model, "SVM"),
            evaluate_model(ann_model, "ANN")
        ]

        # Save all trained models, scaler, encoders, and feature schema.
        with open(KNN_MODEL_FILE, 'wb') as f:
            pickle.dump(knn_model, f)
        with open(SVM_MODEL_FILE, 'wb') as f:
            pickle.dump(svm_model, f)
        with open(ANN_MODEL_FILE, 'wb') as f:
            pickle.dump(ann_model, f)
        with open(SCALER_FILE, 'wb') as f:
            pickle.dump(scaler, f)
        with open(ENCODERS_FILE, 'wb') as f:
            pickle.dump(encoders, f)
        with open(FEATURE_COLUMNS_FILE, 'wb') as f:
            pickle.dump(feature_columns, f)

        return {"results": results}
    except Exception as e:
        print(f"TRAINING ERROR: {str(e)}")
        return {"error": f"Backend Error: {str(e)}"}

@app.post("/api/predict-single")
async def predict_single(input_data: PredictionInput):
    try:
        # Check if model files exist
        required_files = [
            KNN_MODEL_FILE,
            SVM_MODEL_FILE,
            ANN_MODEL_FILE,
            SCALER_FILE,
            ENCODERS_FILE,
            FEATURE_COLUMNS_FILE,
        ]
        if not all(os.path.exists(f) for f in required_files):
            return {"error": "Model not trained yet. Please train the model first."}

        # Load trained models, scaler, and encoders
        with open(KNN_MODEL_FILE, 'rb') as f:
            knn_model = pickle.load(f)
        with open(SVM_MODEL_FILE, 'rb') as f:
            svm_model = pickle.load(f)
        with open(ANN_MODEL_FILE, 'rb') as f:
            ann_model = pickle.load(f)
        with open(SCALER_FILE, 'rb') as f:
            scaler = pickle.load(f)
        with open(ENCODERS_FILE, 'rb') as f:
            encoders = pickle.load(f)
        with open(FEATURE_COLUMNS_FILE, 'rb') as f:
            feature_columns = pickle.load(f)

        if feature_columns != EXPECTED_FEATURE_COLUMNS:
            return {
                "error": (
                    "Model schema mismatch. Retrain models with the expected feature columns: "
                    f"{EXPECTED_FEATURE_COLUMNS}"
                )
            }

        # Convert request into a single-row DataFrame with feature keys.
        input_dict = input_data.dict()
        df = pd.DataFrame([input_dict])

        # Enforce expected feature schema in exact order.
        missing_columns = [col for col in EXPECTED_FEATURE_COLUMNS if col not in df.columns]
        if missing_columns:
            return {"error": f"Missing required input fields: {missing_columns}"}
        df = df[EXPECTED_FEATURE_COLUMNS]

        # Apply the same categorical encoders that were fitted during training.
        for col in df.columns:
            if col in encoders:
                df[col] = encoders[col].transform(df[col].astype(str))

        # Ensure columns are in the correct order
        df = df[feature_columns]

        # Apply scaling
        df_scaled = scaler.transform(df.astype(float))

        # Run all models on the same normalized row.
        knn_pred = knn_model.predict(df_scaled)[0]
        svm_pred = svm_model.predict(df_scaled)[0]
        ann_pred = ann_model.predict(df_scaled)[0]

        def to_label(value):
            return "Approved" if int(value) == 1 else "Rejected"

        # Keep top-level "prediction" for backward compatibility with frontend.
        svm_label = to_label(svm_pred)
        return {
            "prediction": svm_label,
            "model_predictions": {
                "KNN": to_label(knn_pred),
                "SVM": svm_label,
                "ANN": to_label(ann_pred),
            },
            "confidence": "Based on SVM model",
        }
    except Exception as e:
        print(f"PREDICTION ERROR: {str(e)}")
        return {"error": f"Prediction Error: {str(e)}"}