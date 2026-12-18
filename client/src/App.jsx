
import { useState, useMemo } from "react";

const LABELS = {
  face: "Face visibility",
  sharpness: "Sharpness",
  lighting: "Lighting",
  resolution: "Resolution",
  expression: "Expression & eye contact",
  composition: "Composition",
  background: "Background",
  solo: "Solo photo",
  authenticity: "Authenticity",
};

function PhotoPreview({ file, onRemove }) {
  const previewUrl = useMemo(
    () => URL.createObjectURL(file),
    [file]
  );

  return (
    <div className="flex items-center gap-3 border border-blue-200 rounded-md p-2 max-w-[250px] bg-white">
      {previewUrl && (
        <img
          src={previewUrl}
          alt={file.name}
          className="w-[65px] h-[65px] object-cover rounded"
        />
      )}

      <div className="min-w-0">
        <p className="text-xs text-slate-700 break-all">
          {file.name}
        </p>

        <button
          onClick={onRemove}
          className="text-xs text-red-600 hover:text-red-800 mt-1"
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function Result({ r }) {
  return (
    <div className="bg-white border border-blue-200 rounded-lg p-[22px] mb-6">
      <div className="flex justify-between items-center gap-3">
        <div>
          {r.rank && (
            <span className="text-xs text-purple-700 font-bold">
              Rank #{r.rank}
            </span>
          )}

          <h2 className="text-xl font-semibold text-blue-950 mt-1">
            {r.verdict}
          </h2>

          <p className="text-sm text-slate-600 mt-1">
            Photo: {r.name}
          </p>
        </div>

        <div className="text-3xl font-bold text-green-600 shrink-0">
          {r.rating}
          <small className="text-sm text-slate-500">/10</small>
        </div>
      </div>

      {r.potential > r.rating && (
        <p className="text-sm text-slate-600 mt-3">
          Potential score:{" "}
          <strong className="text-blue-950">
            {r.potential}/10
          </strong>
        </p>
      )}

      <h3 className="text-base font-semibold text-blue-950 mt-7 mb-4">
        Score breakdown
      </h3>

      {r.breakdown?.map((b) => (
        <div className="my-4" key={b.factor}>
          <div className="flex justify-between text-[13px] mb-2 text-slate-700">
            <span>{LABELS[b.factor] || b.factor}</span>
            <span>{b.score}/100</span>
          </div>

          <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-600 rounded-full"
              style={{ width: `${b.score}%` }}
            />
          </div>
        </div>
      ))}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-7">
        <div>
          <h3 className="text-base font-semibold text-blue-950">
            Strengths
          </h3>

          <ul className="pl-5 text-[13px] leading-7 text-slate-700 list-disc">
            {r.strengths?.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-base font-semibold text-blue-950">
            Weaknesses
          </h3>

          <ul className="pl-5 text-[13px] leading-7 text-slate-700 list-disc">
            {r.weaknesses?.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

      <h3 className="text-base font-semibold text-blue-950 mt-7 mb-4">
        Suggestions for improvement
      </h3>

      {r.improvements?.map((t) => (
        <div
          className="border border-blue-200 rounded-md p-3 my-3"
          key={t.factor}
        >
          <strong className="text-sm text-blue-950">
            {LABELS[t.factor] || t.factor}
          </strong>

          <p className="text-[13px] text-slate-600 leading-relaxed mt-1">
            {t.tip}
          </p>

          <small className="text-green-600">
            Potential gain: +{t.gain}
          </small>
        </div>
      ))}

      {r.notes?.length > 0 && (
        <div className="bg-blue-50 p-3 text-[13px] mt-5 rounded-md text-slate-700">
          <strong className="text-blue-950">Notes</strong>

          {r.notes.map((n, i) => (
            <p key={i} className="mt-1">
              {n}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [files, setFiles] = useState([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pick = (list) => {
    const selected = [...list].filter((f) =>
      ["image/jpeg", "image/png", "image/webp"].includes(f.type)
    );

    if (!selected.length) {
      setError("Please select JPG, PNG or WebP images.");
      return;
    }

    setFiles((current) => [...current, ...selected].slice(0, 3));
    setResults(null);
    setError("");
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, i) => i !== index));
    setResults(null);
  };

  const analyze = async () => {
    setLoading(true);
    setError("");
    setResults(null);

    try {
      const fd = new FormData();

      files.forEach((file) => {
        fd.append("photos", file);
      });

      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/analyze`, {
        method: "POST",
        body: fd,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      setResults(data.results);
    } catch (e) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-blue-50 text-slate-800">
      <div className="max-w-[850px] mx-auto px-5 py-6 sm:py-8">

        <header className="mb-[30px]">
          <h1 className="text-[28px] font-bold text-blue-950 mb-2">
            Profile Photo Analyzer
          </h1>

          <p className="text-sm text-slate-600">
            Analyze your photos and get suggestions to improve them.
          </p>
        </header>

        <section className="bg-white border border-blue-200 rounded-lg p-5 mb-6">
          <h2 className="text-xl font-semibold text-blue-950">
            Upload Photos
          </h2>

          <p className="text-sm text-slate-600 mt-2">
            Select up to 3 photos (JPG, PNG or WebP).
          </p>

          <label
            htmlFor="photo-upload"
            className="block border-2 border-dashed border-blue-300 rounded-md p-6 text-center cursor-pointer text-slate-700 mt-4 hover:border-purple-500 hover:bg-purple-50 transition-colors"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files);
            }}
          >
            <input
              id="photo-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => {
                pick(e.target.files);
                e.target.value = "";
              }}
            />

            <p className="text-sm">
              Click here or drag and drop your photos
            </p>
          </label>

          {files.length > 0 && (
            <div className="flex flex-wrap gap-4 mt-5">
              {files.map((file, i) => (
                <PhotoPreview
                  key={`${file.name}-${i}`}
                  file={file}
                  onRemove={() => removeFile(i)}
                />
              ))}
            </div>
          )}

          {error && (
            <p className="text-red-600 text-sm mt-4">
              {error}
            </p>
          )}

          <button
            disabled={!files.length || loading}
            onClick={analyze}
            className="w-full p-[13px] mt-5 bg-purple-600 text-white rounded-md text-[15px] hover:bg-purple-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Analyzing photos..." : "Analyze Photos"}
          </button>
        </section>

        {results && (
          <section>
            <h2 className="text-xl font-semibold text-blue-950 mb-5">
              Analysis Results
            </h2>

            {results.map((r) => (
              <Result key={r.index} r={r} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
