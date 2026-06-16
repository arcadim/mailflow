import { useState, useRef, useEffect, useCallback } from "react";

async function callClaude(messages, systemPrompt) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, systemPrompt }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Error desconocido");
  return data.text;
}

const initialContacts = [
  { id: 1, name: "María García", email: "maria@empresa.com", tag: "VIP", avatar: "MG", color: "purple" },
  { id: 2, name: "Carlos López", email: "carlos@startup.mx", tag: "Lead", avatar: "CL", color: "teal" },
  { id: 3, name: "Ana Martínez", email: "ana@negocio.es", tag: "Cliente", avatar: "AM", color: "coral" },
  { id: 4, name: "Pedro Ruiz", email: "pedro@corp.com", tag: "VIP", avatar: "PR", color: "purple" },
  { id: 5, name: "Laura Sánchez", email: "laura@tienda.mx", tag: "Lead", avatar: "LS", color: "teal" },
  { id: 6, name: "Jordi Puig", email: "jordi@empresa.cat", tag: "Cliente", avatar: "JP", color: "coral" },
];

const initialCampaigns = [
  { id: 1, name: "Oferta de verano 2025", status: "sent", sent: 8240, open: 31.2, click: 7.8, date: "Hace 2 días" },
  { id: 2, name: "Bienvenida nuevos usuarios", status: "sent", sent: 1100, open: 44.5, click: 12.1, date: "Hace 1 semana" },
  { id: 3, name: "Newsletter septiembre", status: "scheduled", sent: null, open: null, click: null, date: "15 sep 2025" },
  { id: 4, name: "Campaña flash 48h", status: "draft", sent: null, open: null, click: null, date: "Borrador" },
];

const avatarColors = {
  purple: { bg: "#EEEDFE", color: "#534AB7" },
  teal: { bg: "#E1F5EE", color: "#0F6E56" },
  coral: { bg: "#FAECE7", color: "#993C1D" },
};

const statusBadge = {
  sent: { label: "Enviada", bg: "#E1F5EE", color: "#0F6E56" },
  scheduled: { label: "Programada", bg: "#EEEDFE", color: "#534AB7" },
  draft: { label: "Borrador", bg: "#F1EFE8", color: "#5F5E5A" },
};

const QUICK_PROMPTS = [
  "Escribe un asunto atractivo para una oferta de verano",
  "Mejora el texto de mi email para aumentar conversiones",
  "Sugiere el mejor horario para enviar mi campaña",
  "Analiza por qué baja mi tasa de apertura",
  "Crea un email de bienvenida para nuevos suscriptores",
  "Dame ideas para segmentar mi audiencia",
];

// ─── Default email blocks ───────────────────────────────────────────────────

const DEFAULT_BLOCKS = [
  {
    id: "header-1", type: "header",
    data: { text: "¡Tu oferta especial!", subtitle: "Septiembre 2025", bgColor: "#534AB7", textColor: "#ffffff" }
  },
  {
    id: "text-1", type: "text",
    data: { html: "<p>Hola,</p><p>Tenemos una <strong>oferta exclusiva</strong> para ti. No dejes pasar esta oportunidad de acceder a nuestros mejores productos a precios increíbles.</p>" }
  },
  {
    id: "button-1", type: "button",
    data: { text: "Ver oferta", url: "#", bgColor: "#534AB7", textColor: "#ffffff", align: "center" }
  },
  {
    id: "divider-1", type: "divider",
    data: {}
  },
  {
    id: "text-2", type: "text",
    data: { html: "<p style='color:#888;font-size:13px;'>¿Tienes preguntas? Contáctanos en <a href='mailto:hola@empresa.com'>hola@empresa.com</a></p>" }
  },
];

// ─── Block renderers ────────────────────────────────────────────────────────

function BlockHeader({ data, onChange, selected }) {
  return (
    <div style={{ background: data.bgColor || "#534AB7", padding: "32px 32px 28px", textAlign: "center", position: "relative" }}>
      <div
        contentEditable suppressContentEditableWarning
        onBlur={e => onChange({ ...data, text: e.target.innerText })}
        style={{ color: data.textColor || "#fff", fontSize: 22, fontWeight: 600, outline: "none", cursor: "text", marginBottom: 6 }}
      >{data.text}</div>
      <div
        contentEditable suppressContentEditableWarning
        onBlur={e => onChange({ ...data, subtitle: e.target.innerText })}
        style={{ color: data.textColor || "#fff", opacity: 0.8, fontSize: 13, outline: "none", cursor: "text" }}
      >{data.subtitle}</div>
      {selected && (
        <div style={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 4 }}>
          {["#534AB7", "#0F6E56", "#993C1D", "#222", "#e03e2d"].map(c => (
            <div key={c} onClick={e => { e.stopPropagation(); onChange({ ...data, bgColor: c }); }}
              style={{ width: 16, height: 16, borderRadius: "50%", background: c, cursor: "pointer", border: data.bgColor === c ? "2px solid white" : "2px solid transparent" }} />
          ))}
        </div>
      )}
    </div>
  );
}

function BlockText({ data, onChange }) {
  const ref = useRef();
  return (
    <div
      ref={ref}
      contentEditable suppressContentEditableWarning
      onBlur={e => onChange({ ...data, html: e.target.innerHTML })}
      dangerouslySetInnerHTML={{ __html: data.html }}
      style={{ padding: "16px 32px", fontSize: 14, color: "#333", lineHeight: 1.75, outline: "none", cursor: "text", minHeight: 48 }}
    />
  );
}

function BlockButton({ data, onChange, selected }) {
  return (
    <div style={{ padding: "16px 32px", textAlign: data.align || "center" }}>
      <span
        contentEditable suppressContentEditableWarning
        onBlur={e => onChange({ ...data, text: e.target.innerText })}
        style={{
          display: "inline-block", background: data.bgColor || "#534AB7", color: data.textColor || "#fff",
          padding: "11px 28px", borderRadius: 6, fontSize: 14, fontWeight: 500,
          outline: "none", cursor: "text", userSelect: "text",
        }}
      >{data.text}</span>
      {selected && (
        <div style={{ marginTop: 8, display: "flex", gap: 6, justifyContent: data.align || "center" }}>
          {["left", "center", "right"].map(a => (
            <button key={a} onClick={() => onChange({ ...data, align: a })}
              style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, border: `0.5px solid ${data.align === a ? "#534AB7" : "#d0d0ca"}`, background: data.align === a ? "#EEEDFE" : "white", color: data.align === a ? "#534AB7" : "#666", cursor: "pointer" }}>
              {a === "left" ? "← Izq" : a === "center" ? "· Centro" : "Der →"}
            </button>
          ))}
          <div style={{ width: 1, background: "#e0e0da", margin: "0 2px" }} />
          {["#534AB7", "#0F6E56", "#e03e2d", "#222"].map(c => (
            <div key={c} onClick={() => onChange({ ...data, bgColor: c })}
              style={{ width: 18, height: 18, borderRadius: 4, background: c, cursor: "pointer", border: data.bgColor === c ? "2px solid #534AB7" : "2px solid transparent" }} />
          ))}
        </div>
      )}
    </div>
  );
}

function BlockImage({ data, onChange }) {
  return (
    <div style={{ padding: "8px 32px", textAlign: data.align || "center" }}>
      {data.src ? (
        <img src={data.src} alt={data.alt || ""} style={{ maxWidth: "100%", borderRadius: 6 }} />
      ) : (
        <div style={{ background: "#f0f0eb", border: "1.5px dashed #c0c0ba", borderRadius: 8, padding: "32px 16px", textAlign: "center", color: "#888", fontSize: 13, cursor: "pointer" }}
          onClick={() => { const url = prompt("URL de la imagen:"); if (url) onChange({ ...data, src: url }); }}>
          <div style={{ fontSize: 28, marginBottom: 6 }}>🖼</div>
          Haz clic para añadir imagen
        </div>
      )}
    </div>
  );
}

function BlockDivider({ data, onChange }) {
  return (
    <div style={{ padding: "8px 32px" }}>
      <hr style={{ border: "none", borderTop: `${data.thickness || 1}px solid ${data.color || "#e8e8e4"}`, margin: 0 }} />
    </div>
  );
}

function BlockColumns({ data, onChange }) {
  const cols = data.cols || ["<p>Columna 1</p>", "<p>Columna 2</p>"];
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length}, 1fr)`, gap: 16, padding: "12px 32px" }}>
      {cols.map((html, i) => (
        <div key={i}
          contentEditable suppressContentEditableWarning
          onBlur={e => {
            const newCols = [...cols]; newCols[i] = e.target.innerHTML;
            onChange({ ...data, cols: newCols });
          }}
          dangerouslySetInnerHTML={{ __html: html }}
          style={{ fontSize: 13, color: "#333", lineHeight: 1.7, outline: "none", border: "1px dashed #e0e0da", borderRadius: 6, padding: 10, minHeight: 48, cursor: "text" }}
        />
      ))}
    </div>
  );
}

function BlockSocial({ data }) {
  const links = data.links || ["facebook", "twitter", "instagram", "linkedin"];
  const icons = { facebook: "📘", twitter: "🐦", instagram: "📷", linkedin: "💼" };
  return (
    <div style={{ padding: "16px 32px", textAlign: "center", display: "flex", justifyContent: "center", gap: 12 }}>
      {links.map(l => (
        <span key={l} style={{ fontSize: 22, cursor: "pointer" }}>{icons[l] || "🔗"}</span>
      ))}
    </div>
  );
}

function BlockFooter({ data, onChange }) {
  return (
    <div style={{ background: data.bgColor || "#f4f4f2", padding: "16px 32px", textAlign: "center" }}>
      <div
        contentEditable suppressContentEditableWarning
        onBlur={e => onChange({ ...data, text: e.target.innerHTML })}
        dangerouslySetInnerHTML={{ __html: data.text || "<p style='font-size:11px;color:#aaa;'>© 2025 Tu Empresa · <a href='#'>Cancelar suscripción</a> · <a href='#'>Ver en navegador</a></p>" }}
        style={{ outline: "none", fontSize: 11, color: "#aaa", cursor: "text" }}
      />
    </div>
  );
}

// ─── Block wrapper (drag handle + selection + delete) ────────────────────────

function Block({ block, index, selected, onSelect, onChange, onDelete, onMoveUp, onMoveDown, onDragStart, onDragOver, onDrop, isDragOver }) {
  const renderContent = () => {
    switch (block.type) {
      case "header": return <BlockHeader data={block.data} onChange={d => onChange(block.id, d)} selected={selected} />;
      case "text": return <BlockText data={block.data} onChange={d => onChange(block.id, d)} />;
      case "button": return <BlockButton data={block.data} onChange={d => onChange(block.id, d)} selected={selected} />;
      case "image": return <BlockImage data={block.data} onChange={d => onChange(block.id, d)} />;
      case "divider": return <BlockDivider data={block.data} onChange={d => onChange(block.id, d)} />;
      case "columns": return <BlockColumns data={block.data} onChange={d => onChange(block.id, d)} />;
      case "social": return <BlockSocial data={block.data} />;
      case "footer": return <BlockFooter data={block.data} onChange={d => onChange(block.id, d)} />;
      default: return null;
    }
  };

  return (
    <div
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={e => { e.preventDefault(); onDragOver(index); }}
      onDrop={() => onDrop(index)}
      onClick={() => onSelect(block.id)}
      style={{
        position: "relative",
        outline: selected ? "2px solid #534AB7" : isDragOver ? "2px dashed #AFA9EC" : "2px solid transparent",
        outlineOffset: -1,
        cursor: "default",
        transition: "outline 0.1s",
        background: "white",
      }}
    >
      {/* Drag handle + controls */}
      {selected && (
        <div style={{ position: "absolute", top: 4, right: 4, zIndex: 10, display: "flex", gap: 4 }}>
          <button onClick={e => { e.stopPropagation(); onMoveUp(); }}
            style={{ width: 22, height: 22, border: "0.5px solid #d0d0ca", borderRadius: 4, background: "white", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>↑</button>
          <button onClick={e => { e.stopPropagation(); onMoveDown(); }}
            style={{ width: 22, height: 22, border: "0.5px solid #d0d0ca", borderRadius: 4, background: "white", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>↓</button>
          <button onClick={e => { e.stopPropagation(); onDelete(block.id); }}
            style={{ width: 22, height: 22, border: "0.5px solid #f0b0b0", borderRadius: 4, background: "#fff5f5", color: "#c00", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>
      )}
      {selected && (
        <div style={{ position: "absolute", top: 4, left: 4, zIndex: 10 }}>
          <div style={{ width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", cursor: "grab", fontSize: 13, color: "#aaa" }}>⋮⋮</div>
        </div>
      )}
      {renderContent()}
    </div>
  );
}

// ─── WYSIWYG Editor ──────────────────────────────────────────────────────────

function WysiwygEditor({ blocks, setBlocks, emailSubject, setEmailSubject, onAiGenerate, editorAiLoading }) {
  const [selectedId, setSelectedId] = useState(null);
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [editorAiInput, setEditorAiInput] = useState("");
  const [activeFormat, setActiveFormat] = useState({});
  const [showAddMenu, setShowAddMenu] = useState(null); // index to insert after

  // Track active formatting
  useEffect(() => {
    const update = () => {
      setActiveFormat({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
      });
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  const exec = (cmd, value) => { document.execCommand(cmd, false, value); };

  const updateBlock = (id, newData) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, data: newData } : b));
  };

  const deleteBlock = (id) => {
    setBlocks(prev => prev.filter(b => b.id !== id));
    setSelectedId(null);
  };

  const moveBlock = (id, dir) => {
    setBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleDrop = (toIndex) => {
    if (dragFrom === null || dragFrom === toIndex) return;
    setBlocks(prev => {
      const next = [...prev];
      const [moved] = next.splice(dragFrom, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
    setDragFrom(null);
    setDragOver(null);
  };

  const addBlock = (type, afterIndex) => {
    const id = `${type}-${Date.now()}`;
    const defaults = {
      header: { text: "Nuevo encabezado", subtitle: "Subtítulo", bgColor: "#534AB7", textColor: "#ffffff" },
      text: { html: "<p>Escribe tu texto aquí...</p>" },
      button: { text: "Llamada a la acción", url: "#", bgColor: "#534AB7", textColor: "#ffffff", align: "center" },
      image: { src: "", alt: "", align: "center" },
      divider: {},
      columns: { cols: ["<p>Columna izquierda</p>", "<p>Columna derecha</p>"] },
      social: { links: ["facebook", "twitter", "instagram", "linkedin"] },
      footer: { bgColor: "#f4f4f2", text: "<p style='font-size:11px;color:#aaa;'>© 2025 Tu Empresa · <a href='#'>Cancelar suscripción</a></p>" },
    };
    const newBlock = { id, type, data: defaults[type] || {} };
    setBlocks(prev => {
      const next = [...prev];
      next.splice(afterIndex + 1, 0, newBlock);
      return next;
    });
    setSelectedId(id);
    setShowAddMenu(null);
  };

  const blockLabels = {
    header: "Encabezado", text: "Texto", button: "Botón", image: "Imagen",
    divider: "Separador", columns: "Columnas", social: "Redes sociales", footer: "Pie de página",
  };
  const blockIcons = {
    header: "▬", text: "¶", button: "⬜", image: "🖼",
    divider: "─", columns: "⬛⬛", social: "◎", footer: "═",
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 0, height: "100%", minHeight: 0 }}>

      {/* Left: canvas */}
      <div style={{ display: "flex", flexDirection: "column", gap: 0, overflow: "hidden" }}>
        {/* Toolbar */}
        <div style={{ background: "white", borderBottom: "0.5px solid #e0e0da", padding: "7px 12px", display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
          {/* Text formatting */}
          {[
            { cmd: "bold", label: <strong>B</strong>, key: "bold" },
            { cmd: "italic", label: <em>I</em>, key: "italic" },
            { cmd: "underline", label: <u>U</u>, key: "underline" },
          ].map(({ cmd, label, key }) => (
            <button key={cmd} onMouseDown={e => { e.preventDefault(); exec(cmd); }}
              style={{ width: 28, height: 28, border: `0.5px solid ${activeFormat[key] ? "#534AB7" : "#d0d0ca"}`, borderRadius: 4, background: activeFormat[key] ? "#EEEDFE" : "white", color: activeFormat[key] ? "#534AB7" : "#333", cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {label}
            </button>
          ))}
          <div style={{ width: 1, height: 20, background: "#e0e0da", margin: "0 4px" }} />
          {[
            { cmd: "justifyLeft", label: "⬸" },
            { cmd: "justifyCenter", label: "≡" },
            { cmd: "justifyRight", label: "⬹" },
          ].map(({ cmd, label }) => (
            <button key={cmd} onMouseDown={e => { e.preventDefault(); exec(cmd); }}
              style={{ width: 28, height: 28, border: "0.5px solid #d0d0ca", borderRadius: 4, background: "white", cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {label}
            </button>
          ))}
          <div style={{ width: 1, height: 20, background: "#e0e0da", margin: "0 4px" }} />
          <select onMouseDown={e => e.preventDefault()} onChange={e => exec("fontSize", e.target.value)}
            style={{ height: 28, border: "0.5px solid #d0d0ca", borderRadius: 4, fontSize: 12, padding: "0 6px", cursor: "pointer", outline: "none" }}>
            <option value="">Tamaño</option>
            {[1, 2, 3, 4, 5].map(s => <option key={s} value={s}>{[10, 12, 14, 18, 24][s - 1]}px</option>)}
          </select>
          <div style={{ width: 1, height: 20, background: "#e0e0da", margin: "0 4px" }} />
          <button onMouseDown={e => { e.preventDefault(); const url = prompt("URL del enlace:"); if (url) exec("createLink", url); }}
            style={{ height: 28, padding: "0 10px", border: "0.5px solid #d0d0ca", borderRadius: 4, background: "white", cursor: "pointer", fontSize: 12 }}>
            🔗 Enlace
          </button>
          <button onMouseDown={e => { e.preventDefault(); const color = prompt("Color (#hex):"); if (color) exec("foreColor", color); }}
            style={{ height: 28, padding: "0 10px", border: "0.5px solid #d0d0ca", borderRadius: 4, background: "white", cursor: "pointer", fontSize: 12 }}>
            🎨 Color
          </button>
          <div style={{ width: 1, height: 20, background: "#e0e0da", margin: "0 4px" }} />
          <button onMouseDown={e => { e.preventDefault(); exec("insertUnorderedList"); }}
            style={{ height: 28, padding: "0 10px", border: "0.5px solid #d0d0ca", borderRadius: 4, background: "white", cursor: "pointer", fontSize: 12 }}>
            • Lista
          </button>
        </div>

        {/* Subject line */}
        <div style={{ background: "#fafaf8", borderBottom: "0.5px solid #e0e0da", padding: "8px 12px", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: "#888", fontWeight: 500, whiteSpace: "nowrap" }}>ASUNTO:</span>
          <input value={emailSubject} onChange={e => setEmailSubject(e.target.value)}
            placeholder="Escribe el asunto del email..."
            style={{ flex: 1, border: "none", background: "transparent", fontSize: 14, fontWeight: 500, outline: "none", color: "#1a1a1a" }} />
        </div>

        {/* Canvas */}
        <div style={{ flex: 1, overflowY: "auto", background: "#e8e8e4", padding: "20px 0" }}
          onClick={() => { setSelectedId(null); setShowAddMenu(null); }}>
          <div style={{ maxWidth: 560, margin: "0 auto", background: "white", boxShadow: "0 2px 12px rgba(0,0,0,0.1)", borderRadius: 4, overflow: "hidden" }}>
            {blocks.map((block, i) => (
              <div key={block.id} style={{ position: "relative" }}
                onMouseEnter={() => setShowAddMenu(i)}
                onMouseLeave={() => setShowAddMenu(null)}>
                <Block
                  block={block} index={i}
                  selected={selectedId === block.id}
                  onSelect={id => { setSelectedId(id); }}
                  onChange={updateBlock}
                  onDelete={deleteBlock}
                  onMoveUp={() => moveBlock(block.id, -1)}
                  onMoveDown={() => moveBlock(block.id, 1)}
                  onDragStart={setDragFrom}
                  onDragOver={setDragOver}
                  onDrop={handleDrop}
                  isDragOver={dragOver === i}
                />
                {/* Add block button between blocks */}
                {showAddMenu === i && (
                  <div style={{ position: "absolute", bottom: -14, left: "50%", transform: "translateX(-50%)", zIndex: 20 }}
                    onMouseEnter={() => setShowAddMenu(i)}
                    onMouseLeave={() => setShowAddMenu(null)}>
                    <div style={{ position: "relative" }}>
                      <button
                        onClick={e => { e.stopPropagation(); setShowAddMenu(showAddMenu === `menu-${i}` ? i : `menu-${i}`); }}
                        style={{ width: 24, height: 24, borderRadius: "50%", background: "#534AB7", color: "white", border: "2px solid white", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 6px rgba(0,0,0,0.2)", lineHeight: 1 }}>
                        +
                      </button>
                      {showAddMenu === `menu-${i}` && (
                        <div style={{ position: "absolute", top: 28, left: "50%", transform: "translateX(-50%)", background: "white", border: "0.5px solid #e0e0da", borderRadius: 10, padding: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", zIndex: 30, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, width: 220 }}
                          onClick={e => e.stopPropagation()}>
                          {Object.entries(blockLabels).map(([type, label]) => (
                            <button key={type} onClick={() => addBlock(type, i)}
                              style={{ padding: "7px 10px", borderRadius: 6, border: "0.5px solid #e0e0da", background: "white", cursor: "pointer", fontSize: 12, textAlign: "left", display: "flex", alignItems: "center", gap: 6, color: "#444" }}>
                              <span style={{ fontSize: 14 }}>{blockIcons[type]}</span> {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {/* Add block at end */}
            <div style={{ padding: "16px", textAlign: "center", borderTop: "0.5px dashed #e0e0da" }}>
              <button onClick={() => addBlock("text", blocks.length - 1)}
                style={{ fontSize: 12, color: "#aaa", background: "none", border: "none", cursor: "pointer" }}>
                + Añadir bloque
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: panel */}
      <div style={{ borderLeft: "0.5px solid #e0e0da", background: "white", display: "flex", flexDirection: "column", overflowY: "auto" }}>
        {/* AI generator */}
        <div style={{ padding: "14px 14px 12px", borderBottom: "0.5px solid #e0e0da" }}>
          <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 8, color: "#534AB7", display: "flex", alignItems: "center", gap: 5 }}>
            <span>✦</span> Generar con IA
          </div>
          <textarea value={editorAiInput} onChange={e => setEditorAiInput(e.target.value)}
            placeholder="Ej: email de bienvenida con 20% de descuento para nuevos clientes..."
            rows={3} style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "0.5px solid #d0d0ca", fontSize: 12, resize: "none", fontFamily: "system-ui", outline: "none", boxSizing: "border-box" }} />
          <button onClick={() => onAiGenerate(editorAiInput, setBlocks, setEmailSubject)} disabled={editorAiLoading || !editorAiInput.trim()}
            style={{ marginTop: 6, width: "100%", padding: "8px", borderRadius: 8, border: "none", background: editorAiLoading || !editorAiInput.trim() ? "#d0d0ca" : "#534AB7", color: "white", fontSize: 12, cursor: editorAiLoading ? "wait" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            {editorAiLoading ? "Generando..." : "✦ Generar email"}
          </button>
        </div>

        {/* Block palette */}
        <div style={{ padding: "12px 14px", borderBottom: "0.5px solid #e0e0da" }}>
          <div style={{ fontSize: 11, color: "#888", fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Bloques</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {Object.entries(blockLabels).map(([type, label]) => (
              <button key={type} onClick={() => addBlock(type, blocks.length - 1)}
                style={{ padding: "8px 10px", borderRadius: 8, border: "0.5px solid #e0e0da", background: "#fafaf8", cursor: "pointer", fontSize: 12, textAlign: "left", display: "flex", alignItems: "center", gap: 6, color: "#555" }}>
                <span>{blockIcons[type]}</span> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Block properties */}
        {selectedId && (() => {
          const block = blocks.find(b => b.id === selectedId);
          if (!block) return null;
          return (
            <div style={{ padding: "12px 14px" }}>
              <div style={{ fontSize: 11, color: "#888", fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Propiedades — {blockLabels[block.type]}
              </div>
              {block.type === "button" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#888", marginBottom: 3 }}>URL del botón</div>
                    <input value={block.data.url || ""} onChange={e => updateBlock(block.id, { ...block.data, url: e.target.value })}
                      placeholder="https://..." style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", fontSize: 12, boxSizing: "border-box", outline: "none" }} />
                  </div>
                </div>
              )}
              {block.type === "image" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#888", marginBottom: 3 }}>URL de imagen</div>
                    <input value={block.data.src || ""} onChange={e => updateBlock(block.id, { ...block.data, src: e.target.value })}
                      placeholder="https://..." style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", fontSize: 12, boxSizing: "border-box", outline: "none" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "#888", marginBottom: 3 }}>Texto alternativo</div>
                    <input value={block.data.alt || ""} onChange={e => updateBlock(block.id, { ...block.data, alt: e.target.value })}
                      placeholder="Descripción de la imagen" style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", fontSize: 12, boxSizing: "border-box", outline: "none" }} />
                  </div>
                </div>
              )}
              {block.type === "divider" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#888", marginBottom: 3 }}>Color</div>
                    <div style={{ display: "flex", gap: 4 }}>
                      {["#e8e8e4", "#534AB7", "#0F6E56", "#e03e2d", "#222"].map(c => (
                        <div key={c} onClick={() => updateBlock(block.id, { ...block.data, color: c })}
                          style={{ width: 20, height: 20, borderRadius: 4, background: c, cursor: "pointer", border: block.data.color === c ? "2px solid #534AB7" : "2px solid transparent" }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <button onClick={() => deleteBlock(selectedId)} style={{ marginTop: 12, width: "100%", padding: "7px", borderRadius: 6, border: "0.5px solid #f0b0b0", background: "#fff5f5", color: "#c00", fontSize: 12, cursor: "pointer" }}>
                Eliminar bloque
              </button>
            </div>
          );
        })()}

        {/* Config */}
        <div style={{ padding: "12px 14px", borderTop: "0.5px solid #e0e0da", marginTop: "auto" }}>
          <div style={{ fontSize: 11, color: "#888", fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Configuración de envío</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <input placeholder="Nombre del remitente" defaultValue="Tu Empresa" style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", fontSize: 12, outline: "none", boxSizing: "border-box" }} />
            <input placeholder="email@tuempresa.com" style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", fontSize: 12, outline: "none", boxSizing: "border-box" }} />
            <select style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", fontSize: 12, outline: "none" }}>
              <option>Enviar ahora</option>
              <option>Programar envío</option>
              <option>Guardar borrador</option>
            </select>
          </div>
          <button style={{ marginTop: 10, width: "100%", padding: "9px", borderRadius: 8, border: "none", background: "#534AB7", color: "white", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
            Enviar campaña
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Shared components ───────────────────────────────────────────────────────

function StatCard({ label, value, change, positive = true, icon }) {
  return (
    <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: "14px 16px", flex: 1 }}>
      <div style={{ fontSize: 12, color: "#888", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
        <i className={`ti ${icon}`} style={{ fontSize: 13 }} />{label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 500, color: "#1a1a1a" }}>{value}</div>
      <div style={{ fontSize: 11, color: positive ? "#0F6E56" : "#A32D2D", marginTop: 4 }}>{change}</div>
    </div>
  );
}

function Avatar({ initials, color, size = 36 }) {
  const c = avatarColors[color] || avatarColors.purple;
  return (
    <div style={{ width: size, height: size, minWidth: size, borderRadius: "50%", background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.35, fontWeight: 500 }}>
      {initials}
    </div>
  );
}

function BarChart({ data }) {
  const max = Math.max(...data.map(d => d.v));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 80, marginTop: 8 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
          <div style={{ width: "100%", borderRadius: "3px 3px 0 0", background: i === data.length - 1 ? "#534AB7" : "#AFA9EC", height: `${(d.v / max) * 70}px` }} />
          <span style={{ fontSize: 9, color: "#aaa" }}>{d.l}</span>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ open, click }) {
  const r = 36, cx = 44, cy = 44, circ = 2 * Math.PI * r;
  const segments = [
    { pct: open / 100, color: "#534AB7", label: "Apertura", val: `${open}%` },
    { pct: click / 100, color: "#5DCAA5", label: "Clics", val: `${click}%` },
    { pct: 1 - open / 100 - click / 100, color: "#e8e8e4", label: "Sin acción", val: `${(100 - open - click).toFixed(1)}%` },
  ];
  let offset = 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <svg width={88} height={88} viewBox="0 0 88 88">
        {segments.map((s, i) => {
          const dash = s.pct * circ;
          const el = <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={14} strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={-offset * circ} style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />;
          offset += s.pct;
          return el;
        })}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {segments.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#666" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
            <span>{s.label}</span>
            <span style={{ fontWeight: 500, color: "#1a1a1a" }}>{s.val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────

export default function App() {
  const [panel, setPanel] = useState("dashboard");
  const [campaigns] = useState(initialCampaigns);
  const [contacts] = useState(initialContacts);
  const [aiMessages, setAiMessages] = useState([
    { role: "ai", text: "¡Hola! Soy tu asistente de email marketing con IA. Puedo ayudarte a escribir emails que conviertan, analizar métricas, segmentar audiencias y mucho más. ¿En qué trabajamos hoy?" }
  ]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [emailSubject, setEmailSubject] = useState("¡Tu oferta especial te espera!");
  const [blocks, setBlocks] = useState(DEFAULT_BLOCKS);
  const [editorAiLoading, setEditorAiLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [aiMessages]);

  const panelTitles = {
    dashboard: "Dashboard", campaigns: "Campañas", editor: "Editor de campaña",
    contacts: "Contactos", analytics: "Analítica", ai: "Asistente IA",
  };

  async function sendAiMessage(text) {
    if (!text.trim() || aiLoading) return;
    const userMsg = { role: "user", text };
    setAiMessages(prev => [...prev, userMsg]);
    setAiInput("");
    setAiLoading(true);
    try {
      const history = [...aiMessages, userMsg].map(m => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text }));
      const reply = await callClaude(history, "Eres un experto en email marketing con 15 años de experiencia. Responde siempre en español, de forma concisa y práctica.");
      setAiMessages(prev => [...prev, { role: "ai", text: reply }]);
    } catch (e) {
      setAiMessages(prev => [...prev, { role: "ai", text: `Error: ${e.message}` }]);
    }
    setAiLoading(false);
  }

  async function handleAiGenerate(prompt, setBlocks, setEmailSubject) {
    if (!prompt.trim()) return;
    setEditorAiLoading(true);
    try {
      const instruction = `Genera un email de marketing profesional en español basado en: "${prompt}".
Responde SOLO en JSON válido sin markdown:
{
  "subject": "asunto del email",
  "header": { "text": "título principal", "subtitle": "subtítulo", "bgColor": "#534AB7" },
  "body": "cuerpo del email en HTML simple con <p> y <strong>",
  "cta": "texto del botón CTA",
  "footer": "texto del pie en HTML"
}`;
      const reply = await callClaude([{ role: "user", content: instruction }],
        "Eres un copywriter experto. Responde siempre en JSON puro, sin backticks ni markdown.");
      const parsed = JSON.parse(reply.replace(/```json|```/g, "").trim());
      if (parsed.subject) setEmailSubject(parsed.subject);
      setBlocks([
        { id: `header-${Date.now()}`, type: "header", data: { text: parsed.header?.text || parsed.subject, subtitle: parsed.header?.subtitle || "", bgColor: parsed.header?.bgColor || "#534AB7", textColor: "#ffffff" } },
        { id: `text-${Date.now() + 1}`, type: "text", data: { html: parsed.body || "<p>Contenido generado</p>" } },
        { id: `button-${Date.now() + 2}`, type: "button", data: { text: parsed.cta || "Ver más", url: "#", bgColor: "#534AB7", textColor: "#ffffff", align: "center" } },
        { id: `divider-${Date.now() + 3}`, type: "divider", data: {} },
        { id: `footer-${Date.now() + 4}`, type: "footer", data: { bgColor: "#f4f4f2", text: parsed.footer || "<p style='font-size:11px;color:#aaa;'>© 2025 Tu Empresa · <a href='#'>Cancelar suscripción</a></p>" } },
      ]);
    } catch (e) {
      alert("Error generando el email. Intenta de nuevo.");
    }
    setEditorAiLoading(false);
  }

  const navSections = [
    { title: "Principal", items: [{ id: "dashboard", icon: "ti-layout-dashboard", label: "Dashboard" }, { id: "campaigns", icon: "ti-send", label: "Campañas" }, { id: "editor", icon: "ti-pencil", label: "Editor" }] },
    { title: "Audiencia", items: [{ id: "contacts", icon: "ti-users", label: "Contactos" }, { id: "analytics", icon: "ti-chart-bar", label: "Analítica" }] },
    { title: "IA", items: [{ id: "ai", icon: "ti-brain", label: "Asistente IA" }] },
  ];

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "system-ui, sans-serif", background: "#f6f5f2" }}>
      {/* Sidebar */}
      <aside style={{ width: 210, minWidth: 210, background: "white", borderRight: "0.5px solid #e0e0da", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 14px 13px", fontSize: 15, fontWeight: 500, borderBottom: "0.5px solid #e0e0da", display: "flex", alignItems: "center", gap: 8 }}>
          <i className="ti ti-mail-fast" style={{ fontSize: 18, color: "#534AB7" }} /> MailFlow
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
          {navSections.map(({ title, items }) => (
            <div key={title}>
              <div style={{ fontSize: 10, color: "#aaa", letterSpacing: "0.07em", textTransform: "uppercase", padding: "10px 14px 4px", fontWeight: 500 }}>{title}</div>
              {items.map(item => (
                <button key={item.id} onClick={() => setPanel(item.id)} style={{
                  display: "flex", alignItems: "center", gap: 9, padding: "8px 14px", fontSize: 13,
                  cursor: "pointer", borderRadius: 8, margin: "1px 8px", border: "none",
                  width: "calc(100% - 16px)", textAlign: "left",
                  background: panel === item.id ? "#EEEDFE" : "none",
                  color: panel === item.id ? "#534AB7" : "#666",
                  fontWeight: panel === item.id ? 500 : 400,
                }}>
                  <i className={`ti ${item.icon}`} style={{ fontSize: 15 }} />{item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div style={{ padding: 12, borderTop: "0.5px solid #e0e0da" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#888" }}>
            <Avatar initials="TU" color="purple" size={28} /> Mi cuenta
          </div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        <div style={{ background: "white", borderBottom: "0.5px solid #e0e0da", padding: "11px 20px", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 500, flex: 1 }}>{panelTitles[panel]}</span>
          <button onClick={() => setPanel("ai")} style={{ padding: "6px 12px", borderRadius: 8, fontSize: 13, cursor: "pointer", border: "0.5px solid #d0d0ca", background: "white", display: "flex", alignItems: "center", gap: 6 }}>
            <i className="ti ti-sparkles" style={{ color: "#534AB7" }} /> IA
          </button>
          <button onClick={() => setPanel("editor")} style={{ padding: "6px 12px", borderRadius: 8, fontSize: 13, cursor: "pointer", border: "none", background: "#534AB7", color: "white", display: "flex", alignItems: "center", gap: 6 }}>
            <i className="ti ti-plus" /> Nueva campaña
          </button>
        </div>

        {/* Editor fills full remaining height */}
        {panel === "editor" ? (
          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <WysiwygEditor
              blocks={blocks} setBlocks={setBlocks}
              emailSubject={emailSubject} setEmailSubject={setEmailSubject}
              onAiGenerate={handleAiGenerate} editorAiLoading={editorAiLoading}
            />
          </div>
        ) : (
          <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>

            {/* DASHBOARD */}
            {panel === "dashboard" && (
              <div>
                <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
                  <StatCard label="Suscriptores" value="12,480" change="↑ +3.2% este mes" icon="ti-users" />
                  <StatCard label="Tasa apertura" value="28.4%" change="↑ +1.1% vs anterior" icon="ti-mail-opened" />
                  <StatCard label="Tasa de clics" value="6.7%" change="↑ +0.4% vs anterior" icon="ti-cursor-text" />
                  <StatCard label="Ingresos" value="€4,320" change="↓ -2.1% vs anterior" positive={false} icon="ti-currency-euro" />
                </div>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  Campañas recientes
                  <button onClick={() => setPanel("campaigns")} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 6, border: "0.5px solid #d0d0ca", background: "white", cursor: "pointer" }}>Ver todas</button>
                </div>
                <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, overflow: "hidden", marginBottom: 20 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 70px", padding: "8px 16px", background: "#f6f5f2", fontSize: 10, fontWeight: 500, color: "#888", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    <span>Nombre</span><span>Estado</span><span>Enviados</span><span>Apertura</span><span>Clics</span><span></span>
                  </div>
                  {campaigns.map(c => {
                    const b = statusBadge[c.status];
                    return (
                      <div key={c.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 70px", padding: "10px 16px", alignItems: "center", fontSize: 13, borderTop: "0.5px solid #f0f0ea" }}>
                        <span><strong style={{ fontSize: 13 }}>{c.name}</strong><br /><span style={{ fontSize: 11, color: "#888" }}>{c.date}</span></span>
                        <span><span style={{ background: b.bg, color: b.color, borderRadius: 20, padding: "2px 8px", fontSize: 11, fontWeight: 500 }}>{b.label}</span></span>
                        <span>{c.sent?.toLocaleString() ?? "—"}</span>
                        <span>{c.open ? `${c.open}%` : "—"}</span>
                        <span>{c.click ? `${c.click}%` : "—"}</span>
                        <span><button onClick={() => setPanel(c.status !== "sent" ? "editor" : "analytics")} style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, border: "0.5px solid #d0d0ca", background: "white", cursor: "pointer" }}>Ver</button></span>
                      </div>
                    );
                  })}
                </div>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 10 }}>Accesos rápidos con IA</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                  {[
                    { icon: "ti-sparkles", title: "Generar asunto", desc: "Asuntos que aumentan la apertura", prompt: "Escríbeme 5 asuntos de email irresistibles para una tienda online de moda con oferta de verano del 30%" },
                    { icon: "ti-pencil", title: "Crear email", desc: "Copies que convierten", prompt: "Escribe el cuerpo de un email de marketing para lanzar un nuevo producto digital con precio especial de lanzamiento" },
                    { icon: "ti-chart-bar", title: "Analizar métricas", desc: "Mejora tu rendimiento", prompt: "Mi campaña tiene 28% de apertura y 6.7% de clics. ¿Cómo puedo mejorar estos números? Dame estrategias concretas." },
                  ].map(item => (
                    <div key={item.title} onClick={() => { setPanel("ai"); setTimeout(() => sendAiMessage(item.prompt), 100); }}
                      style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: "14px 16px", cursor: "pointer" }}>
                      <i className={`ti ${item.icon}`} style={{ fontSize: 20, color: "#534AB7", marginBottom: 6, display: "block" }} />
                      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: "#888" }}>{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CAMPAIGNS */}
            {panel === "campaigns" && (
              <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 100px", padding: "9px 16px", background: "#f6f5f2", fontSize: 10, fontWeight: 500, color: "#888", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  <span>Campaña</span><span>Estado</span><span>Enviados</span><span>Apertura</span><span>Clics</span><span>Fecha</span><span></span>
                </div>
                {campaigns.map(c => {
                  const b = statusBadge[c.status];
                  return (
                    <div key={c.id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 100px", padding: "11px 16px", alignItems: "center", fontSize: 13, borderTop: "0.5px solid #f0f0ea" }}>
                      <strong>{c.name}</strong>
                      <span><span style={{ background: b.bg, color: b.color, borderRadius: 20, padding: "2px 8px", fontSize: 11, fontWeight: 500 }}>{b.label}</span></span>
                      <span>{c.sent?.toLocaleString() ?? "—"}</span>
                      <span>{c.open ? `${c.open}%` : "—"}</span>
                      <span>{c.click ? `${c.click}%` : "—"}</span>
                      <span style={{ fontSize: 12, color: "#888" }}>{c.date}</span>
                      <span style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => setPanel("editor")} style={{ fontSize: 11, padding: "4px 7px", borderRadius: 6, border: "0.5px solid #d0d0ca", background: "white", cursor: "pointer" }}>Editar</button>
                        <button onClick={() => setPanel("analytics")} style={{ fontSize: 11, padding: "4px 7px", borderRadius: 6, border: "0.5px solid #d0d0ca", background: "white", cursor: "pointer" }}>Stats</button>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* CONTACTS */}
            {panel === "contacts" && (
              <div>
                <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                  <input placeholder="Buscar contactos..." style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "0.5px solid #d0d0ca", fontSize: 13, fontFamily: "system-ui", outline: "none" }} />
                  <button style={{ padding: "8px 14px", borderRadius: 8, border: "0.5px solid #d0d0ca", background: "white", fontSize: 13, cursor: "pointer" }}>Filtrar</button>
                  <button style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "#534AB7", color: "white", fontSize: 13, cursor: "pointer" }}>+ Añadir</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
                  {contacts.map(c => (
                    <div key={c.id} style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
                      <Avatar initials={c.avatar} color={c.color} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</div>
                        <div style={{ fontSize: 11, color: "#888" }}>{c.email}</div>
                        <span style={{ fontSize: 10, padding: "2px 6px", borderRadius: 10, background: "#f6f5f2", color: "#666", marginTop: 3, display: "inline-block" }}>{c.tag}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ANALYTICS */}
            {panel === "analytics" && (
              <div>
                <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                  <StatCard label="Emails enviados" value="9,340" change="Última campaña" icon="ti-send" />
                  <StatCard label="Tasa apertura" value="31.2%" change="↑ vs 28% media" icon="ti-mail-opened" />
                  <StatCard label="Clics únicos" value="728" change="7.8% CTR" icon="ti-cursor-text" />
                  <StatCard label="Bajas" value="12" change="0.13% tasa baja" icon="ti-user-minus" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                  <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>Aperturas por día</div>
                    <BarChart data={[{ l: "L", v: 420 }, { l: "M", v: 890 }, { l: "X", v: 1240 }, { l: "J", v: 980 }, { l: "V", v: 640 }, { l: "S", v: 310 }, { l: "D", v: 190 }]} />
                  </div>
                  <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Distribución de interacción</div>
                    <DonutChart open={31.2} click={7.8} />
                  </div>
                </div>
                <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: "14px 16px" }}>
                  <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                    <i className="ti ti-sparkles" style={{ color: "#534AB7" }} /> Análisis IA de esta campaña
                  </div>
                  <div style={{ fontSize: 13, color: "#555", lineHeight: 1.7, background: "#f6f5f2", borderRadius: 8, padding: "12px 14px" }}>
                    Tu campaña tuvo un <strong>rendimiento superior a la media</strong> del sector (25% apertura). El martes fue el día con más aperturas. El asunto corto con número específico contribuyó al CTR alto.
                  </div>
                  <button onClick={() => { setPanel("ai"); setTimeout(() => sendAiMessage("Analiza los resultados: 8240 enviados, 31.2% apertura, 7.8% clics, 12 bajas. Dame recomendaciones."), 100); }}
                    style={{ marginTop: 10, padding: "7px 14px", borderRadius: 8, border: "0.5px solid #AFA9EC", background: "#EEEDFE", color: "#534AB7", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                    <i className="ti ti-sparkles" /> Análisis completo con IA ↗
                  </button>
                </div>
              </div>
            )}

            {/* AI PANEL */}
            {panel === "ai" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 240px", gap: 16, height: "calc(100vh - 120px)" }}>
                <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                  <div style={{ padding: "12px 16px", borderBottom: "0.5px solid #e0e0da", display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 500 }}>
                    <i className="ti ti-brain" style={{ fontSize: 18, color: "#534AB7" }} />
                    Asistente IA de email marketing
                    <span style={{ marginLeft: "auto", fontSize: 11, background: "#EEEDFE", color: "#534AB7", padding: "2px 8px", borderRadius: 20 }}>Claude</span>
                  </div>
                  <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {aiMessages.map((msg, i) => (
                      <div key={i} style={{ maxWidth: "85%", alignSelf: msg.role === "ai" ? "flex-start" : "flex-end", display: "flex", flexDirection: "column", gap: 3 }}>
                        <div style={{ fontSize: 10, color: "#aaa", textAlign: msg.role === "ai" ? "left" : "right" }}>{msg.role === "ai" ? "IA Asistente" : "Tú"}</div>
                        <div style={{ padding: "9px 12px", borderRadius: 12, fontSize: 13, lineHeight: 1.6, background: msg.role === "ai" ? "#f6f5f2" : "#534AB7", color: msg.role === "ai" ? "#1a1a1a" : "white", borderBottomLeftRadius: msg.role === "ai" ? 4 : 12, borderBottomRightRadius: msg.role === "user" ? 4 : 12, whiteSpace: "pre-wrap" }}>
                          {msg.text}
                        </div>
                      </div>
                    ))}
                    {aiLoading && (
                      <div style={{ alignSelf: "flex-start", background: "#f6f5f2", borderRadius: 12, padding: "10px 14px", display: "flex", gap: 4 }}>
                        {[0, 0.2, 0.4].map((d, i) => <span key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#534AB7", display: "inline-block", animation: `blink 1.2s ${d}s infinite` }} />)}
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                  <div style={{ padding: "6px 16px 8px", display: "flex", gap: 6, flexWrap: "wrap", borderTop: "0.5px solid #f0f0ea" }}>
                    {QUICK_PROMPTS.slice(0, 3).map(p => (
                      <button key={p} onClick={() => sendAiMessage(p)} style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, border: "0.5px solid #d0d0ca", background: "white", color: "#666", cursor: "pointer", fontFamily: "system-ui" }}>{p}</button>
                    ))}
                  </div>
                  <div style={{ padding: "10px 16px", borderTop: "0.5px solid #e0e0da", display: "flex", gap: 8 }}>
                    <textarea value={aiInput} onChange={e => setAiInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendAiMessage(aiInput); } }}
                      placeholder="Escribe tu pregunta... (Enter para enviar)"
                      rows={2} style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "0.5px solid #d0d0ca", fontSize: 13, resize: "none", fontFamily: "system-ui", outline: "none", lineHeight: 1.5 }} />
                    <button onClick={() => sendAiMessage(aiInput)} disabled={aiLoading}
                      style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "#534AB7", color: "white", cursor: "pointer", alignSelf: "flex-end", fontSize: 13 }}>
                      <i className="ti ti-send" />
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ background: "white", border: "0.5px solid #e0e0da", borderRadius: 12, padding: "14px 16px" }}>
                    <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 10 }}>Prompts rápidos</div>
                    {QUICK_PROMPTS.map(p => (
                      <button key={p} onClick={() => sendAiMessage(p)} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", borderRadius: 8, border: "none", background: "none", fontSize: 12, color: "#555", cursor: "pointer", marginBottom: 2, lineHeight: 1.4, fontFamily: "system-ui" }}>
                        › {p}
                      </button>
                    ))}
                  </div>
                  <div style={{ background: "#EEEDFE", border: "0.5px solid #AFA9EC", borderRadius: 12, padding: "12px 14px" }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: "#534AB7", marginBottom: 6 }}>✦ Consejo del día</div>
                    <div style={{ fontSize: 11, color: "#3C3489", lineHeight: 1.6 }}>Los emails enviados entre martes y jueves a las 10:00–11:00 tienen hasta un 20% más de apertura.</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes blink{0%,80%,100%{opacity:0.2}40%{opacity:1}}`}</style>
    </div>
  );
}
