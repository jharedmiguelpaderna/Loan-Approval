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
};

type TableRow = Record<string, string | number | null>;

function formatPercentage(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [datasetInfo, setDatasetInfo] = useState<DatasetInfo | null>(null);
  const [previewRows, setPreviewRows] = useState<TableRow[]>([]);
  const [metrics, setMetrics] = useState<ModelResult[]>([]);
  const [loading, setLoading] = useState(false);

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

  const championModel = metrics.length > 0 ? metrics.reduce((best, cur) => (cur.Accuracy > best.Accuracy ? cur : best), metrics[0]).Algorithm : null;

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
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b45309]">Model Insights</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">Process & Train Workspace</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  Train the KNN, SVM, and ANN models from the uploaded dataset and compare the results in the next section.
                </p>
              </div>
            </div>

            <button
              onClick={handleTrain}
              disabled={!file || loading}
              className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-full bg-slate-950 px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {loading ? 'Training models...' : 'Train and Compare'}
            </button>

            <div className="mt-8 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-950">Workflow Summary</p>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                Upload first, then train the models. Results and preview are displayed below on the same page.
              </p>
            </div>
          </div>
        </section>

        {metrics.length > 0 && (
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
                  {metrics.map((result) => (
                    <tr key={result.Algorithm} className="font-medium transition-colors hover:bg-amber-50/30">
                      <td className="p-4 font-bold text-slate-900">{result.Algorithm}</td>
                      <td className="p-4 font-mono text-emerald-600">{formatPercentage(result.Accuracy)}</td>
                      <td className="p-4 font-mono text-slate-700">{formatPercentage(result.Precision)}</td>
                      <td className="p-4 font-mono text-slate-700">{formatPercentage(result.Recall)}</td>
                      <td className="p-4 font-mono text-slate-700">{formatPercentage(result.F1_Score)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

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
      </main>
    </div>
  );
}