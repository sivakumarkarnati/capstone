import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Cpu, Recycle, RefreshCw, ShieldAlert, Sparkles, Upload } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import api, { getErrorMessage } from '../services/api';

export default function AiIdentifierPage() {
  const { user } = useAuth();
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [description, setDescription] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError('');
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!imageFile) {
      setError('Please select an image of your electronic device first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      formData.append('description', description);
      const { data } = await api.post('/ai/identify', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to analyze uploaded image.'));
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <div className={user ? 'space-y-6' : 'mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8'}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            <Cpu className="h-3.5 w-3.5" />
            Demo Classification System (AI-Ready Architecture)
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            AI-Ready E-Waste Identifier & Disposal Advisor
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Upload a photo of your electronic item to get category classification, reuse options, repair vs. recycling guidance, and safe disposal steps.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Transparency Notice:</strong> This module runs in <strong>Demo Classification Mode</strong> using local image-metadata inspection and keyword heuristics. No external ML vision model is loaded yet; the service layer is modular so a trained TensorFlow/PyTorch or Vision API classifier can be plugged in directly.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAnalyze}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center transition hover:border-emerald-400">
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
            {previewUrl ? (
              <img src={previewUrl} alt="Uploaded device preview" className="mx-auto max-h-56 rounded-xl object-contain" />
            ) : (
              <div className="flex flex-col items-center py-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">Click to upload device image</p>
                <p className="mt-1 text-xs text-slate-500">PNG, JPG, JPEG, or WEBP (max 5 MB)</p>
              </div>
            )}
          </label>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Optional Product Hint (helps demo matching)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., old Dell laptop, cracked smartphone, lithium power bank"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            <span>{loading ? 'Analyzing Device...' : 'Identify E-Waste Item'}</span>
          </button>
        </form>

        <div className="lg:col-span-7">
          {!result ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <Recycle className="h-12 w-12 text-emerald-200" />
              <h3 className="mt-4 text-base font-bold text-slate-800">Upload an Image to See Disposal Insights</h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                Our analyzer recommends the right recycling category, highlights possible reuse paths, advises repair vs. recycling, and shares safe handling instructions.
              </p>
            </div>
          ) : (
            <div className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    {result.classification_mode}
                  </span>
                  <h2 className="mt-2 text-xl font-bold text-emerald-950">{result.identified_category}</h2>
                  <p className="text-xs text-slate-500">{result.detected_product_type}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 px-3 py-2 text-right">
                  <p className="text-[11px] font-semibold uppercase text-emerald-700">Est. Reward Rate</p>
                  <p className="text-lg font-extrabold text-emerald-900">+{result.estimated_points_per_kg} pts/kg</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                <p><strong>Image Analysis:</strong> {result.analysis_details?.image_resolution} ({result.analysis_details?.format})</p>
                <p className="mt-1">{result.analysis_details?.match_basis}</p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <RefreshCw className="h-4 w-4 text-emerald-600" />
                  Possible Reuse Options
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {(result.reuse_options || []).map((opt) => (
                    <li key={opt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{opt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <h3 className="text-sm font-bold text-emerald-950">Repair or Recycle Recommendation</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{result.repair_or_recycle_suggestion}</p>
              </div>

              <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-rose-900">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  Safe Disposal Methods
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{result.safe_disposal_methods}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  Recommended Category: <strong className="text-emerald-800">{result.recommended_recycling_category}</strong>
                </p>
                <Link
                  to={
                    result.recommended_category_id
                      ? `/book-pickup?category=${result.recommended_category_id}`
                      : '/book-pickup'
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <span>Book Pickup for This Category</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title="AI E-Waste Identifier" subtitle="Demo device classifier & safe disposal advisor">
        {content}
      </DashboardLayout>
    );
  }
  return <PublicLayout>{content}</PublicLayout>;
}
