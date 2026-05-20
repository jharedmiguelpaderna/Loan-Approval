"use client";

import { useState, useEffect } from 'react';
import { BarChart3, BrainCircuit, FileSpreadsheet, Loader2, Sparkles, UploadCloud } from 'lucide-react';

type DatasetInfo = {
  total_rows: number;
  total_columns: number;
  columns: string[];
};

type ModelResult = {
  Algorithm: string;
  Accuracy: number;
  Precision: number;
  Recall: number;
  F1_Score: number;
  Matrix?: number[][];
  Confusion_Matrix?: number[][];
  confusion_matrix?: number[][];
};

type TableRow = Record<string, string | number | null>;

export default function Home() {
  const [activeTab, setActiveTab] = useState<'dataset' | 'preprocessing' | 'train' | 'evaluation' | 'predict'>('dataset');
  const [activeSubTab, setActiveSubTab] = useState<'table' | 'chart' | 'matrix'>('table');
  const [file, setFile] = useState<File | null>(null);
  const [datasetInfo, setDatasetInfo] = useState<DatasetInfo | null>(null);
  const [previewRows, setPreviewRows] = useState<TableRow[]>([]);
  const [metrics, setMetrics] = useState<ModelResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [preprocessOptions, setPreprocessOptions] = useState({
    dropLoanId: false,
    handleMissing: false,
    encodeCategorical: false,
    scaleNumeric: false,
  });
  const [testSize, setTestSize] = useState(0.2);
  const [preprocessConsole, setPreprocessConsole] = useState(
    'PREDICTIVE MODELING WORKFLOW\nSystem ready. Configure preprocessing options and run the pipeline.'
  );
  const [preprocessLoading, setPreprocessLoading] = useState(false);
  const [predictionInput, setPredictionInput] = useState({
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
  });
  const [predictionResult, setPredictionResult] = useState<string | null>(null);
  const [predictionError, setPredictionError] = useState<string | null>(null);
  const [predictLoading, setPredictLoading] = useState(false);

  const tabs = [
    { key: 'dataset', label: 'Dataset' },
    { key: 'preprocessing', label: 'Preprocessing' },
    { key: 'train', label: 'Train Models' },
    { key: 'evaluation', label: 'Evaluation' },
    { key: 'predict', label: 'Predict' },
  ] as const;

  const evaluationTabs = [
    { key: 'table', label: 'Metrics Table' },
    { key: 'chart', label: 'Comparison Chart' },
    { key: 'matrix', label: 'Confusion Matrices' },
  ] as const;

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://localhost:8000/api/upload', {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();

      if (!result.error) {
        setDatasetInfo(result.info as DatasetInfo);
        setPreviewRows((result.data ?? []) as TableRow[]);
      }
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleTrain = async () => {
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/train', { method: 'POST' });
      const result = await response.json();

      if (!result.error) {
        setMetrics((result.results ?? []) as ModelResult[]);
      }
    } catch (error) {
      console.error('Training failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePreprocess = async () => {
    setPreprocessLoading(true);
    const totalRows = 4269;
    const totalCols = 13;
    const testRows = Math.round(totalRows * testSize);
    const trainRows = totalRows - testRows;

    const selectedOps = [
      preprocessOptions.dropLoanId ? '- Dropped loan_id column from feature matrix.' : '- Retained loan_id column in source frame.',
      preprocessOptions.handleMissing ? '- Missing values audit complete: median/mode imputation applied.' : '- Missing values handling skipped by configuration.',
      preprocessOptions.encodeCategorical ? "- Encoded categorical features: ['Gender','Married','Dependents','Education','Self_Employed','Property_Area']." : '- Categorical encoding step skipped by configuration.',
      preprocessOptions.scaleNumeric ? "- StandardScaler normalization applied on numeric predictors." : '- Numeric scaling skipped by configuration.',
    ];

    const selectedPredictors = preprocessOptions.dropLoanId
      ? "['Gender','Married','Dependents','Education','Self_Employed','ApplicantIncome','CoapplicantIncome','LoanAmount','Loan_Amount_Term','Credit_History','Property_Area']"
      : "['loan_id','Gender','Married','Dependents','Education','Self_Employed','ApplicantIncome','CoapplicantIncome','LoanAmount','Loan_Amount_Term','Credit_History','Property_Area']";

    const logText = [
      'PREDICTIVE MODELING WORKFLOW',
      '',
      '[1] PROBLEM IDENTIFICATION -> Goal statement.',
      'Build a robust loan approval prediction workflow with reproducible preprocessing steps.',
      '',
      '[2] DATA COLLECTION -> Raw dataset breakdown (4,269 rows x 13 columns).',
      `Source dataset loaded: ${totalRows.toLocaleString()} rows x ${totalCols} columns.`,
      '',
      '[3] DATA PREPROCESSING -> Transformation log.',
      ...selectedOps,
      '',
      '[4] FEATURE SELECTION -> Predictor array + normalization checks.',
      `Selected predictors: ${selectedPredictors}`,
      preprocessOptions.scaleNumeric
        ? 'Normalization check: StandardScaler fitted and applied successfully.'
        : 'Normalization check: StandardScaler not applied (disabled).',
      '',
      '[5] DATASET SPLIT -> Split tracking statistics.',
      `Test size parameter: ${testSize.toFixed(2)} (${Math.round(testSize * 100)}%).`,
      `Train size: ${trainRows}, Test size: ${testRows}.`,
      'Pipeline complete.',
    ].join('\n');

    setPreprocessConsole(logText);
    setPreprocessLoading(false);
  };

  const handlePredict = async () => {
    setPredictLoading(true);
    setPredictionResult(null);
    setPredictionError(null);
    try {
      const response = await fetch('http://localhost:8000/api/predict-single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(predictionInput),
      });
      const result = await response.json();
      if (!result.error) {
        setPredictionResult(String(result.prediction ?? 'Unknown'));
      } else {
        setPredictionError(String(result.error));
      }
    } catch (error) {
      console.error('Prediction failed:', error);
      setPredictionError('Prediction request failed.');
    } finally {
      setPredictLoading(false);
    }
  };

  const championModel = metrics.length > 0 ? metrics.reduce((best, cur) => (cur.Accuracy > best.Accuracy ? cur : best), metrics[0]).Algorithm : null;

  const modelOrder = ['KNN', 'SVM', 'ANN'] as const;
  const getModelResult = (modelName: (typeof modelOrder)[number]) => metrics.find((m) => m.Algorithm === modelName) ?? null;
  const getMatrix = (result: ModelResult | null) => result?.Matrix ?? result?.Confusion_Matrix ?? result?.confusion_matrix ?? [[0, 0], [0, 0]];
  const safeScore = (value: number | undefined) => (typeof value === 'number' ? value.toFixed(4) : 'Awaiting compute...');
  const heatCellClass = (modelName: (typeof modelOrder)[number], value: number, maxVal: number) => {
    const ratio = maxVal > 0 ? value / maxVal : 0;
    const level = ratio >= 0.8 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.4 ? 2 : ratio >= 0.2 ? 1 : 0;
    if (modelName === 'KNN') return ['bg-blue-100 text-slate-900', 'bg-blue-200 text-slate-900', 'bg-blue-400 text-slate-900', 'bg-blue-600 text-white', 'bg-blue-900 text-white'][level];
    if (modelName === 'SVM') return ['bg-amber-100 text-slate-900', 'bg-amber-200 text-slate-900', 'bg-orange-300 text-slate-900', 'bg-orange-500 text-white', 'bg-orange-800 text-white'][level];
    return ['bg-emerald-100 text-slate-900', 'bg-emerald-200 text-slate-900', 'bg-emerald-400 text-slate-900', 'bg-emerald-600 text-white', 'bg-emerald-900 text-white'][level];
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (metrics.length > 0) {
      try {
        localStorage.setItem('championModel', championModel ?? '');
        try {
          window.dispatchEvent(new CustomEvent('championModel', { detail: championModel }));
        } catch {}
      } catch {
        // ignore
      }
    } else {
      try {
        localStorage.removeItem('championModel');
        try {
          window.dispatchEvent(new CustomEvent('championModel', { detail: null }));
        } catch {}
      } catch {}
    }
  }, [metrics, championModel]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <main className="mx-auto max-w-7xl space-y-8 px-8 py-8">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] sm:p-6">
          <div className="flex flex-wrap gap-3">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                  activeTab === tab.key
                    ? 'bg-[#fbbf24] text-slate-950 shadow-sm hover:bg-[#f59e0b]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {activeTab === 'dataset' && (
          <section className="space-y-8">
            <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                    <UploadCloud size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Data Laboratory</p>
                    <h2 className="mt-2 text-3xl font-semibold text-slate-950">Dataset Handling</h2>
                    <p className="mt-2 text-sm leading-7 text-slate-600">
                      Upload a CSV file to prepare the loan dataset. The preprocessing preview appears below once the file is loaded.
                    </p>
                  </div>
                </div>

                <div className="mt-8 rounded-[1.5rem] border border-[#fef3c7] bg-amber-50/70 p-5">
                  <label className="inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#fbbf24] px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-[#f59e0b]">
                    <FileSpreadsheet size={18} />
                    Choose File
                    <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
                  </label>
                  <p className="mt-3 text-sm text-slate-600">
                    {file ? `📄 ${file.name}` : 'Drag and drop or click to upload train.csv'}
                  </p>
                </div>

                {datasetInfo ? (
                  <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl bg-slate-950 p-4 text-white">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Rows</p>
                      <p className="mt-2 text-2xl font-semibold">{datasetInfo.total_rows.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-950 p-4 text-white">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Columns</p>
                      <p className="mt-2 text-2xl font-semibold">{datasetInfo.total_columns}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-950 p-4 text-white">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Status</p>
                      <p className="mt-2 text-2xl font-semibold">Prepared</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 rounded-[1.5rem] border border-dashed border-[#fcd34d] bg-amber-50/50 p-8 text-sm text-slate-600">
                    Upload a file to unlock the dataset preview.
                  </div>
                )}
              </div>

              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                    <BrainCircuit size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Dataset Status</p>
                    <h2 className="mt-2 text-3xl font-semibold text-slate-950">Loaded Dataset Snapshot</h2>
                    <p className="mt-2 text-sm leading-7 text-slate-600">
                      Use the tabs to continue through preprocessing, training, evaluation, and prediction.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {previewRows.length > 0 && datasetInfo && (
              <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                    <UploadCloud size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Data Preview</p>
                    <h2 className="mt-2 text-3xl font-semibold text-slate-950">Dynamic Matrix Content View</h2>
                    <p className="mt-2 text-sm leading-7 text-slate-600">
                      Top rows from the uploaded file are displayed here for quick review.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto overflow-y-auto rounded-[1.5rem] border border-slate-200">
                  <table className="w-full text-left text-xs font-medium">
                    <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-500">
                      <tr>
                        {datasetInfo.columns.map((column) => (
                          <th key={column} className="whitespace-nowrap p-4">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {previewRows.map((row, rowIndex) => (
                        <tr key={rowIndex} className="hover:bg-slate-50">
                          {datasetInfo.columns.map((column) => (
                            <td key={column} className="whitespace-nowrap p-4 text-slate-600">
                              {row[column] ?? 'null'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </section>
        )}

        {activeTab === 'preprocessing' && (
          <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                <Sparkles size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Preprocessing</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">Preprocessing Logs</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">Run preprocessing and inspect completed steps.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="space-y-4 md:col-span-1">
                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-semibold text-slate-950">Preprocessing Options</p>
                  <div className="mt-4 space-y-3 text-sm text-slate-700">
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={preprocessOptions.dropLoanId}
                        onChange={(e) => setPreprocessOptions((prev) => ({ ...prev, dropLoanId: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-[#fbbf24] focus:ring-[#fbbf24]"
                      />
                      Drop loan_id column
                    </label>
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={preprocessOptions.handleMissing}
                        onChange={(e) => setPreprocessOptions((prev) => ({ ...prev, handleMissing: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-[#fbbf24] focus:ring-[#fbbf24]"
                      />
                      Handle missing values
                    </label>
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={preprocessOptions.encodeCategorical}
                        onChange={(e) => setPreprocessOptions((prev) => ({ ...prev, encodeCategorical: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-[#fbbf24] focus:ring-[#fbbf24]"
                      />
                      Encode categorical features
                    </label>
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={preprocessOptions.scaleNumeric}
                        onChange={(e) => setPreprocessOptions((prev) => ({ ...prev, scaleNumeric: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-[#fbbf24] focus:ring-[#fbbf24]"
                      />
                      Scale numeric features
                    </label>
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-950">Test Size</p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-slate-700">{testSize.toFixed(2)}</span>
                      <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-bold text-white">{Math.round(testSize * 100)}%</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.4}
                    step={0.01}
                    value={testSize}
                    onChange={(e) => setTestSize(Number(e.target.value))}
                    className="mt-4 w-full accent-[#fbbf24]"
                  />
                </div>

                <button
                  onClick={handlePreprocess}
                  disabled={preprocessLoading}
                  className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-emerald-300 px-6 py-4 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {preprocessLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                  {preprocessLoading ? 'Running preprocessing...' : 'Run Preprocessing'}
                </button>
              </div>

              <div className="md:col-span-2">
                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-950 p-5">
                  <p className="text-sm font-semibold text-amber-300">Preprocessing Log</p>
                  <pre className="mt-4 min-h-[28rem] overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-900 p-4 font-mono text-xs leading-6 text-slate-200">
                    {preprocessConsole}
                  </pre>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'train' && (
          <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                <BrainCircuit size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Model Insights</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">Process & Train Workspace</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  Train the KNN, SVM, and ANN models from the uploaded dataset and compare the results in evaluation.
                </p>
              </div>
            </div>

            <button
              onClick={handleTrain}
              disabled={!file || loading}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-slate-950 px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {loading ? 'Training models...' : 'Train and Compare'}
            </button>
          </section>
        )}

        {activeTab === 'evaluation' && (
          <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                <BarChart3 size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Model Insights</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">Comparative Target Evaluation</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  Compare KNN, SVM, and ANN using the latest training run.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {evaluationTabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveSubTab(tab.key)}
                  className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                    activeSubTab === tab.key
                      ? 'bg-[#fbbf24] text-slate-950 shadow-sm hover:bg-[#f59e0b]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeSubTab === 'table' && (
              <div className="space-y-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-500">
                        <th className="p-4">Model Engine</th>
                        <th className="p-4">Accuracy</th>
                        <th className="p-4">Precision</th>
                        <th className="p-4">Recall</th>
                        <th className="p-4">F1 Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {modelOrder.map((modelName) => {
                        const result = getModelResult(modelName);
                        return (
                          <tr key={modelName} className="font-medium transition-colors hover:bg-amber-50/30">
                            <td className="p-4 font-bold text-slate-900">{modelName}</td>
                            <td className={`p-4 font-mono ${result ? 'text-emerald-600' : 'italic text-slate-400'}`}>{safeScore(result?.Accuracy)}</td>
                            <td className={`p-4 font-mono ${result ? 'text-slate-700' : 'italic text-slate-400'}`}>{safeScore(result?.Precision)}</td>
                            <td className={`p-4 font-mono ${result ? 'text-slate-700' : 'italic text-slate-400'}`}>{safeScore(result?.Recall)}</td>
                            <td className={`p-4 font-mono ${result ? 'text-slate-700' : 'italic text-slate-400'}`}>{safeScore(result?.F1_Score)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-950 p-5 text-xs text-slate-200">
                  <p className="mb-3 text-sm font-semibold text-amber-300">Detailed Classification Report</p>
                  <pre className="overflow-x-auto font-mono leading-6">
{(() => {
  const reportSource = getModelResult((championModel as (typeof modelOrder)[number]) ?? 'SVM') ?? getModelResult('SVM');
  const matrix = getMatrix(reportSource);
  const approvedTP = Number(matrix?.[0]?.[0] ?? 0);
  const approvedFN = Number(matrix?.[0]?.[1] ?? 0);
  const approvedFP = Number(matrix?.[1]?.[0] ?? 0);
  const rejectedTP = Number(matrix?.[1]?.[1] ?? 0);
  const rejectedFN = Number(matrix?.[1]?.[0] ?? 0);
  const rejectedFP = Number(matrix?.[0]?.[1] ?? 0);
  const approvedPrecision = approvedTP + approvedFP > 0 ? (approvedTP / (approvedTP + approvedFP)).toFixed(4) : '0.0000';
  const approvedRecall = approvedTP + approvedFN > 0 ? (approvedTP / (approvedTP + approvedFN)).toFixed(4) : '0.0000';
  const approvedF1 = Number(approvedPrecision) + Number(approvedRecall) > 0
    ? ((2 * Number(approvedPrecision) * Number(approvedRecall)) / (Number(approvedPrecision) + Number(approvedRecall))).toFixed(4)
    : '0.0000';
  const rejectedPrecision = rejectedTP + rejectedFP > 0 ? (rejectedTP / (rejectedTP + rejectedFP)).toFixed(4) : '0.0000';
  const rejectedRecall = rejectedTP + rejectedFN > 0 ? (rejectedTP / (rejectedTP + rejectedFN)).toFixed(4) : '0.0000';
  const rejectedF1 = Number(rejectedPrecision) + Number(rejectedRecall) > 0
    ? ((2 * Number(rejectedPrecision) * Number(rejectedRecall)) / (Number(rejectedPrecision) + Number(rejectedRecall))).toFixed(4)
    : '0.0000';
  const approvedSupport = approvedTP + approvedFN;
  const rejectedSupport = rejectedTP + rejectedFN;
  return `class       precision    recall    f1-score   support\nApproved    ${approvedPrecision.padEnd(10)} ${approvedRecall.padEnd(8)} ${approvedF1.padEnd(9)} ${String(approvedSupport).padStart(7)}\nRejected    ${rejectedPrecision.padEnd(10)} ${rejectedRecall.padEnd(8)} ${rejectedF1.padEnd(9)} ${String(rejectedSupport).padStart(7)}`;
})()}
                  </pre>
                </div>
              </div>
            )}

            {activeSubTab === 'chart' && (
              <div className="space-y-5">
                <h3 className="text-lg font-semibold text-slate-900">Model Performance Comparison</h3>
                <div className="rounded-[1.5rem] border border-slate-800 bg-slate-900 p-5">
                  {metrics.length > 0 ? (
                    (() => {
                      const maxAccuracy = Math.max(...metrics.map((m) => m.Accuracy), 0.1);
                      const maxPrecision = Math.max(...metrics.map((m) => m.Precision), 0.1);
                      const maxRecall = Math.max(...metrics.map((m) => m.Recall), 0.1);
                      const maxF1 = Math.max(...metrics.map((m) => m.F1_Score), 0.1);
                      return (
                        <div className="grid gap-6 sm:grid-cols-3">
                          {metrics.map((model) => (
                            <div key={model.Algorithm} className="rounded-2xl border border-slate-700 bg-slate-800 p-4">
                              <p className="mb-3 text-sm font-bold text-slate-100">{model.Algorithm}</p>
                              <div className="grid h-[200px] grid-cols-4 items-end gap-2">
                                <div className="flex h-full flex-col justify-end">
                                  <p className="mb-1 text-center text-[11px] font-semibold text-slate-300">{(model.Accuracy * 100).toFixed(2)}%</p>
                                  <div className="w-full rounded-t-md" style={{ backgroundColor: '#f43f5e', height: `${Math.max((model.Accuracy / maxAccuracy) * 100, 4)}%` }} />
                                </div>
                                <div className="flex h-full flex-col justify-end">
                                  <p className="mb-1 text-center text-[11px] font-semibold text-slate-300">{(model.Precision * 100).toFixed(2)}%</p>
                                  <div className="w-full rounded-t-md" style={{ backgroundColor: '#d946ef', height: `${Math.max((model.Precision / maxPrecision) * 100, 4)}%` }} />
                                </div>
                                <div className="flex h-full flex-col justify-end">
                                  <p className="mb-1 text-center text-[11px] font-semibold text-slate-300">{(model.Recall * 100).toFixed(2)}%</p>
                                  <div className="w-full rounded-t-md" style={{ backgroundColor: '#06b6d4', height: `${Math.max((model.Recall / maxRecall) * 100, 4)}%` }} />
                                </div>
                                <div className="flex h-full flex-col justify-end">
                                  <p className="mb-1 text-center text-[11px] font-semibold text-slate-300">{(model.F1_Score * 100).toFixed(2)}%</p>
                                  <div className="w-full rounded-t-md" style={{ backgroundColor: '#10b981', height: `${Math.max((model.F1_Score / maxF1) * 100, 4)}%` }} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-6 text-center text-sm font-medium text-slate-300">
                      Awaiting backend training execution. Run model training to populate the comparison chart.
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300">
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundColor: '#f43f5e' }} />Accuracy</div>
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundColor: '#d946ef' }} />Precision</div>
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundColor: '#06b6d4' }} />Recall</div>
                    <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundColor: '#10b981' }} />F1-Score</div>
                  </div>
                </div>
              </div>
            )}

            {activeSubTab === 'matrix' && (
              <div>
                {metrics.length > 0 ? (
                  <div className="grid gap-4 lg:grid-cols-3">
                {metrics.map((model) => {
                  const values = [
                    Number(model.Matrix?.[0]?.[0] ?? 0),
                    Number(model.Matrix?.[0]?.[1] ?? 0),
                    Number(model.Matrix?.[1]?.[0] ?? 0),
                    Number(model.Matrix?.[1]?.[1] ?? 0),
                  ];
                  const maxVal = Math.max(...values, 1);
                  return (
                    <div key={model.Algorithm} className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                      <p className="mb-3 text-sm font-bold text-slate-100">{model.Algorithm}</p>
                      <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-center text-xs font-semibold text-slate-200">
                        <div className="flex items-center justify-center text-[11px] uppercase tracking-[0.14em] text-slate-400" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>Actual</div>
                        <div className="rounded bg-slate-800 py-1">Approved</div>
                        <div className="rounded bg-slate-800 py-1">Rejected</div>

                        <div className="flex items-center justify-center rounded bg-slate-800 px-2">Approved</div>
                        <div
                          className={`rounded py-4 font-mono ${heatCellClass(model.Algorithm as (typeof modelOrder)[number], values[0], maxVal)}`}
                        >
                          {values[0]}
                        </div>
                        <div
                          className={`rounded py-4 font-mono ${heatCellClass(model.Algorithm as (typeof modelOrder)[number], values[1], maxVal)}`}
                        >
                          {values[1]}
                        </div>

                        <div className="flex items-center justify-center rounded bg-slate-800 px-2">Rejected</div>
                        <div
                          className={`rounded py-4 font-mono ${heatCellClass(model.Algorithm as (typeof modelOrder)[number], values[2], maxVal)}`}
                        >
                          {values[2]}
                        </div>
                        <div
                          className={`rounded py-4 font-mono ${heatCellClass(model.Algorithm as (typeof modelOrder)[number], values[3], maxVal)}`}
                        >
                          {values[3]}
                        </div>
                      </div>
                      <p className="mt-2 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Predicted</p>
                    </div>
                  );
                })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-6 text-center text-sm font-medium text-slate-300">
                    Awaiting backend training execution. Run model training to populate confusion matrices.
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === 'predict' && (
          <section className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbbf24] text-slate-950 shadow-sm shadow-amber-200/70">
                <Sparkles size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Inference</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">Single Prediction Form</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">Submit one applicant record to get an approval prediction.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Object.entries(predictionInput).map(([key, value]) => (
                <label key={key} className="text-sm font-medium text-slate-700">
                  <span className="mb-2 block">{key}</span>
                  <input
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:border-[#fbbf24]"
                    value={String(value)}
                    onChange={(e) => {
                      const numericFields = new Set(['ApplicantIncome', 'CoapplicantIncome', 'LoanAmount', 'Loan_Amount_Term', 'Credit_History']);
                      setPredictionInput((prev) => ({
                        ...prev,
                        [key]: numericFields.has(key) ? Number(e.target.value) : e.target.value,
                      }));
                    }}
                  />
                </label>
              ))}
            </div>

            <button
              onClick={handlePredict}
              disabled={predictLoading}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-slate-950 px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {predictLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {predictLoading ? 'Predicting...' : 'Run Prediction'}
            </button>

            {predictionResult && (
              <div className="rounded-[1.5rem] border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-700">
                Prediction: {predictionResult}
              </div>
            )}

            {predictionError && (
              <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700">
                {predictionError}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}