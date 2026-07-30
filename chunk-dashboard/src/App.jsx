import React, { useState } from "react";
import {
  MessageCircle,
  FileText,
  Hash,
  Type,
  ToggleLeft,
  List,
  Braces,
  Database,
  Scissors,
  Layers,
  PackageCheck,
  Sparkles,
} from "lucide-react";

// ---- Sample records (2 per source, from the jsonl examples) ----

const FORUM_RECORDS = [
  {
    content_id: 2522138872995054638,
    source: "forum",
    chunk_index: 0,
    tokens: 177,
    split: false,
    text:
      "I want to make it so that it only appears when user type something, is there a way to get this done by only using combo box? Hello, unfortunately, this is currently a limitation of the default Combo Box in the React client...",
  },
  {
    content_id: 3728807076986225224,
    source: "forum",
    chunk_index: 0,
    tokens: 84,
    split: false,
    text:
      "The error in the build log is: [compile] BUILD FAILED in 3s. Has anyone experienced the same issue? Could this be related to Java 21 requirements or a Free Tier build environment configuration?",
  },
];

const DOC_RECORDS = [
  {
    content_id: 4835661083289988762,
    source: "documentation",
    chunk_index: 0,
    header: "Introduction",
    breadcrumb: ["Introduction"],
    tokens: 26,
    flagged: false,
    text:
      "[n/a] [Introduction] This document explores advanced configurations and troubleshooting strategies for the SAML module, including multitenant setup, certificate management, login page customization, and deep link integration.",
  },
  {
    content_id: 4835661083289988762,
    source: "documentation",
    chunk_index: 1,
    header: "Advanced Configuration",
    breadcrumb: ["Advanced Configuration"],
    tokens: 26,
    flagged: false,
    text:
      "[n/a] [Advanced Configuration] In this section, you can learn about advanced configurations for the SAML module. For basic configuration and usage, refer to the SAML documentation.",
  },
];

const TYPE_META = {
  int: { label: "int64", icon: Hash, cls: "t-int" },
  str: { label: "string", icon: Type, cls: "t-str" },
  bool: { label: "bool", icon: ToggleLeft, cls: "t-bool" },
  arr: { label: "array<string>", icon: List, cls: "t-arr" },
};

// ---- Real pipeline steps, drawn from loaders.py / chunking.py ----

const FORUM_PIPELINE = [
  {
    icon: Database,
    fn: "fetch_forum_rows()",
    file: "loaders.py",
    desc: "Joins content_mendix_cleaned to documents_mendix_cleaned where source = 'forum', pulling content_id, question and answer.",
  },
  {
    icon: Layers,
    fn: "row_to_document()",
    file: "loaders.py",
    desc: "Builds a Document: text = question + answer, kept separately too in extra.question / extra.answer for the splitter.",
  },
  {
    icon: Scissors,
    fn: "chunk_forum() → TokenTextSplitter",
    file: "chunking.py",
    desc: "Config fetched per source (FORUM_MEN). Default: TokenTextSplitter, chunk_size 512, overlap 64 tok (12.5%), hard_cap 768.",
  },
  {
    icon: PackageCheck,
    fn: "_chunk_thread()",
    file: "chunking.py",
    desc: "If question+answer ≤ 768 tokens, kept as one unsplit chunk. Otherwise each reply is segmented into units and packed within (chunk_size − question tokens), carrying trailing units forward as overlap.",
  },
];

const DOC_PIPELINE = [
  {
    icon: Database,
    fn: "fetch_documentation_rows()",
    file: "loaders.py",
    desc: "Joins content_mendix_cleaned to documents_mendix_cleaned where source = 'documentation', pulling content_id, description and version.",
  },
  {
    icon: Layers,
    fn: "row_to_document()",
    file: "loaders.py",
    desc: "Builds a Document: text = description, title = version. No question/answer split — this is a single flowing document.",
  },
  {
    icon: Scissors,
    fn: "chunk_document() → RecursiveCharacterTextSplitter",
    file: "chunking.py",
    desc: "Config fetched per source (DOC_MEN). Default: RecursiveCharacterTextSplitter, chunk_size 512, overlap 97 tok (19%).",
  },
  {
    icon: Sparkles,
    fn: "split_on_headers()",
    file: "chunking.py",
    desc: "Splits on [Bracket] or markdown #/##/### headers first, building a breadcrumb chain per section — this is what forum threads don't have.",
  },
  {
    icon: PackageCheck,
    fn: "pack_with_overlap() per section",
    file: "chunking.py",
    desc: "Each header section is packed independently up to chunk_size; sections over 8,000 tokens are marked flagged = true for review.",
  },
];

const SOURCES = [
  {
    id: "forum",
    label: "Forum",
    tagline: "Question threads, answered by the community",
    icon: MessageCircle,
    accent: "forum",
    splitter: "TokenTextSplitter",
    overlap: "12.5%",
    fields: [
      { name: "content_id", type: "int" },
      { name: "source", type: "str" },
      { name: "chunk_index", type: "int" },
      { name: "text", type: "str" },
      { name: "tokens", type: "int" },
      { name: "split", type: "bool" },
    ],
    records: FORUM_RECORDS,
    pipeline: FORUM_PIPELINE,
  },
  {
    id: "documentation",
    label: "Documentation",
    tagline: "Structured reference pages, split by heading",
    icon: FileText,
    accent: "doc",
    splitter: "RecursiveCharacterTextSplitter",
    overlap: "19%",
    fields: [
      { name: "content_id", type: "int" },
      { name: "source", type: "str" },
      { name: "chunk_index", type: "int" },
      { name: "text", type: "str" },
      { name: "header", type: "str" },
      { name: "breadcrumb", type: "arr" },
      { name: "tokens", type: "int" },
      { name: "flagged", type: "bool" },
    ],
    records: DOC_RECORDS,
    pipeline: DOC_PIPELINE,
  },
];

const TABS = [
  { id: "pipeline", label: "Pipeline" },
  { id: "schema", label: "Schema" },
  { id: "samples", label: "Samples" },
];

function FieldRow({ field }) {
  const meta = TYPE_META[field.type];
  const Icon = meta.icon;
  return (
    <div className="field-row">
      <span className="field-name">{field.name}</span>
      <span className={`field-type ${meta.cls}`}>
        <Icon size={11} />
        {meta.label}
      </span>
    </div>
  );
}

function RecordCard({ record, fields }) {
  return (
    <div className="record-card">
      <div className="record-head">
        <Braces size={12} />
        <span>
          content_id · {String(record.content_id).slice(0, 8)}… &nbsp;/&nbsp; chunk {record.chunk_index}
        </span>
      </div>
      <div className="record-body">
        {fields
          .filter((f) => f.name !== "content_id" && f.name !== "source" && f.name !== "chunk_index")
          .map((f) => (
            <div className="kv" key={f.name}>
              <span className="k">{f.name}</span>
              <span className="v">
                {f.name === "text"
                  ? record.text
                  : Array.isArray(record[f.name])
                  ? `[${record[f.name].join(", ")}]`
                  : String(record[f.name])}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

function PipelineStep({ step, isLast }) {
  const Icon = step.icon;
  return (
    <div className="pl-step">
      <div className="pl-rail">
        <div className="pl-dot">
          <Icon size={13} />
        </div>
        {!isLast && <div className="pl-line" />}
      </div>
      <div className="pl-content">
        <div className="pl-head">
          <span className="pl-fn">{step.fn}</span>
          <span className="pl-file">{step.file}</span>
        </div>
        <p>{step.desc}</p>
      </div>
    </div>
  );
}

function SourceColumn({ source }) {
  const Icon = source.icon;
  const [tab, setTab] = useState("pipeline");

  return (
    <section className={`source-col accent-${source.accent}`}>
      <header className="source-head">
        <div className="source-icon">
          <Icon size={20} />
        </div>
        <div>
          <h2>{source.label}</h2>
          <p>{source.tagline}</p>
        </div>
        <div className="splitter-badge">{source.splitter}</div>
      </header>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={"tab" + (tab === t.id ? " active" : "")}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "pipeline" && (
        <div className="pipeline">
          {source.pipeline.map((step, i) => (
            <PipelineStep step={step} isLast={i === source.pipeline.length - 1} key={step.fn} />
          ))}
        </div>
      )}

      {tab === "schema" && (
        <div className="schema-block">
          <div className="block-label">{source.fields.length} fields</div>
          <div className="field-list">
            {source.fields.map((f) => (
              <FieldRow field={f} key={f.name} />
            ))}
          </div>
        </div>
      )}

      {tab === "samples" && (
        <div className="record-list">
          {source.records.map((r, i) => (
            <RecordCard record={r} fields={source.fields} key={i} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function App() {
  return (
    <div className="wrap">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');

        :root {
          --bg: #f3f8f9;
          --paper: #ffffff;
          --ink: #10262b;
          --sub: #5b7d84;
          --line: #dbe9ec;
          --teal: #0e8a83;
          --teal-deep: #086b66;
          --blue: #2f6fb0;
          --blue-deep: #1f4f80;
          --amber: #b5791e;
          --violet: #6a5bb0;
        }

        * { box-sizing: border-box; }

        .wrap {
          background: var(--bg);
          background-image:
            radial-gradient(circle at 10% -10%, rgba(14,138,131,0.09), transparent 45%),
            radial-gradient(circle at 95% 0%, rgba(47,111,176,0.08), transparent 40%);
          color: var(--ink);
          font-family: 'Manrope', sans-serif;
          padding: 44px 22px 70px;
          min-height: 100%;
        }

        .inner { max-width: 1080px; margin: 0 auto; }

        .eyebrow {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 11.5px;
          letter-spacing: 0.14em;
          color: var(--teal-deep);
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          font-weight: 600;
        }
        .eyebrow::before {
          content: '';
          width: 6px; height: 6px;
          border-radius: 50%;
          background: var(--teal);
        }

        h1 {
          font-family: 'Manrope', sans-serif;
          font-weight: 800;
          font-size: clamp(26px, 4vw, 36px);
          line-height: 1.15;
          margin: 0 0 10px;
          letter-spacing: -0.01em;
          color: var(--ink);
        }
        h1 span { color: var(--teal); }

        .sub {
          color: var(--sub);
          font-size: 14.5px;
          max-width: 640px;
          line-height: 1.6;
          margin-bottom: 36px;
        }

        .grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          align-items: start;
        }
        @media (max-width: 780px) {
          .grid { grid-template-columns: 1fr; }
        }

        .source-col {
          background: var(--paper);
          border: 1px solid var(--line);
          border-radius: 16px;
          padding: 22px 22px 22px;
          box-shadow: 0 1px 2px rgba(16,38,43,0.04), 0 8px 24px -18px rgba(16,38,43,0.15);
        }

        .source-head {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 18px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--line);
        }
        .source-icon {
          width: 40px; height: 40px;
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .accent-forum .source-icon { background: rgba(14,138,131,0.12); color: var(--teal-deep); }
        .accent-doc .source-icon { background: rgba(47,111,176,0.12); color: var(--blue-deep); }

        .source-head h2 {
          font-size: 17px;
          font-weight: 700;
          margin: 0 0 3px;
          color: var(--ink);
        }
        .source-head p {
          margin: 0;
          font-size: 12.5px;
          color: var(--sub);
        }

        .splitter-badge {
          margin-left: auto;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 10px;
          font-weight: 600;
          padding: 5px 9px;
          border-radius: 7px;
          white-space: nowrap;
          align-self: flex-start;
        }
        .accent-forum .splitter-badge { background: rgba(14,138,131,0.1); color: var(--teal-deep); }
        .accent-doc .splitter-badge { background: rgba(47,111,176,0.1); color: var(--blue-deep); }

        .tabs {
          display: flex;
          gap: 6px;
          margin-bottom: 18px;
        }
        .tab {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0.02em;
          background: #f2f7f7;
          border: 1px solid var(--line);
          border-radius: 999px;
          padding: 6px 13px;
          color: var(--sub);
          cursor: pointer;
        }
        .tab.active {
          color: #fff;
        }
        .accent-forum .tab.active { background: var(--teal-deep); border-color: var(--teal-deep); }
        .accent-doc .tab.active { background: var(--blue-deep); border-color: var(--blue-deep); }

        /* ---- pipeline tab ---- */
        .pipeline { display: flex; flex-direction: column; }
        .pl-step { display: flex; gap: 14px; }
        .pl-rail {
          display: flex;
          flex-direction: column;
          align-items: center;
          flex-shrink: 0;
        }
        .pl-dot {
          width: 30px; height: 30px;
          border-radius: 9px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .accent-forum .pl-dot { background: rgba(14,138,131,0.12); color: var(--teal-deep); }
        .accent-doc .pl-dot { background: rgba(47,111,176,0.12); color: var(--blue-deep); }
        .pl-line {
          width: 2px;
          flex: 1;
          min-height: 22px;
          background: var(--line);
          margin: 2px 0;
        }
        .pl-content { padding-bottom: 18px; padding-top: 3px; }
        .pl-head {
          display: flex;
          align-items: baseline;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 4px;
        }
        .pl-fn {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 13px;
          font-weight: 600;
        }
        .accent-forum .pl-fn { color: var(--teal-deep); }
        .accent-doc .pl-fn { color: var(--blue-deep); }
        .pl-file {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 10.5px;
          color: var(--sub);
        }
        .pl-content p {
          margin: 0;
          font-size: 12.5px;
          line-height: 1.55;
          color: var(--sub);
          max-width: 42ch;
        }

        /* ---- schema tab ---- */
        .block-label {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--sub);
          margin-bottom: 10px;
        }
        .field-list {
          display: flex;
          flex-direction: column;
          border: 1px solid var(--line);
          border-radius: 10px;
          overflow: hidden;
        }
        .field-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 12px;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12.5px;
          border-bottom: 1px solid var(--line);
          background: #fbfdfd;
        }
        .field-row:last-child { border-bottom: none; }
        .field-name { color: var(--ink); font-weight: 500; }

        .field-type {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 10.5px;
          padding: 3px 8px;
          border-radius: 999px;
          font-weight: 600;
        }
        .t-int  { background: rgba(14,138,131,0.12); color: var(--teal-deep); }
        .t-str  { background: rgba(47,111,176,0.12); color: var(--blue-deep); }
        .t-bool { background: rgba(181,121,30,0.13); color: var(--amber); }
        .t-arr  { background: rgba(106,91,176,0.13); color: var(--violet); }

        /* ---- samples tab ---- */
        .record-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .record-card {
          border: 1px solid var(--line);
          border-radius: 10px;
          overflow: hidden;
        }
        .record-head {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #eef6f6;
          padding: 7px 12px;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 10.5px;
          color: var(--teal-deep);
        }
        .accent-doc .record-head { background: #edf3fa; color: var(--blue-deep); }

        .record-body {
          padding: 10px 12px 12px;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .kv {
          display: grid;
          grid-template-columns: 82px 1fr;
          gap: 10px;
          font-size: 12px;
          line-height: 1.5;
        }
        .k {
          font-family: 'IBM Plex Mono', monospace;
          color: var(--sub);
          font-weight: 600;
          font-size: 11px;
          padding-top: 1px;
        }
        .v { color: var(--ink); word-break: break-word; }
      `}</style>

      <div className="inner">
        <div className="eyebrow">Mendix Knowledge Base · Ingestion Pipeline</div>
        <h1>Two sources, <span>two pipelines</span></h1>
        <p className="sub">
          Forum threads and documentation pages don't just look different — they're loaded
          and chunked by different code paths. Forum keeps a whole Q&A thread together unless
          it blows past the hard cap; docs get split on their own headers first. Switch tabs
          below to see the pipeline, the resulting schema, or a couple of real chunks for each.
        </p>

        <div className="grid">
          {SOURCES.map((s) => (
            <SourceColumn source={s} key={s.id} />
          ))}
        </div>
      </div>
    </div>
  );
}