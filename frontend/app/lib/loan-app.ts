export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

export type DatasetInfo = {
  total_rows: number;
  total_columns: number;
  columns: string[];
};

export type TableRow = Record<string, string | number | null>;

export type ModelResult = {
  Algorithm: string;
  Accuracy: number;
  Precision: number;
  Recall: number;
  F1_Score: number;
  Matrix?: number[][];
};

export type PredictionInput = {
  Gender: string;
  Married: string;
  Dependents: string;
  Education: string;
  Self_Employed: string;
  ApplicantIncome: number;
  CoapplicantIncome: number;
  LoanAmount: number;
  Loan_Amount_Term: number;
  Credit_History: number;
  Property_Area: string;
};

export const defaultPredictionInput: PredictionInput = {
  Gender: 'Male',
  Married: 'No',
  Dependents: '0',
  Education: 'Graduate',
  Self_Employed: 'No',
  ApplicantIncome: 5000,
  CoapplicantIncome: 0,
  LoanAmount: 150,
  Loan_Amount_Term: 360,
  Credit_History: 1,
  Property_Area: 'Urban',
};

export const defaultChecklist = ['Missing Values Handled', 'Categorical Encoding', 'Feature Scaling'];

export const formatPercentage = (value: number) => `${(value * 100).toFixed(1)}%`;

export const mapPredictionLabel = (prediction: string | null) => {
  if (prediction === 'Approved') {
    return {
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      label: 'Loan Approved',
    };
  }

  return {
    tone: 'bg-rose-50 text-rose-700 border-rose-200',
    label: 'Loan Rejected',
  };
};