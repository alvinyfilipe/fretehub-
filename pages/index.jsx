import { useState, useRef, useEffect } from "react";

const initialCarriers = [
  {
    id: 1,
    nome: "Transportadora Rápida SP",
    contato: "(11) 98765-4321",
    email: "cotacao@rapidasp.com.br",
    responsavel: "Carlos Mendes",
    regioes: ["Ourinhos", "Marília", "Bauru", "São Paulo", "Campinas"],
    tabela: [
      { tamanho: "pequeno", minVol: 1, maxVol: 10, preco: 85.0 },
      { tamanho: "médio", minVol: 1, maxVol: 10, preco: 145.0 },
      { tamanho: "grande", minVol: 1, maxVol: 5, preco: 220.0 },
      { tamanho: "pequeno", minVol: 11, maxVol: 50, preco: 72.0 },
      { tamanho: "médio", minVol: 11, maxVol: 50, preco: 125.0 },
    ],
    prazo: "2 dias úteis",
    obs: "Entrega no período da manhã",
  },
  {
    id: 2,
    nome: "LogFlex Transportes",
    contato: "(14) 3322-1100",
    email: "frete@logflex.com.br",
    responsavel: "Ana Paula Souza",
    regioes: ["Ourinhos", "Jacarezinho", "Londrina", "Assis"],
    tabela: [
      { tamanho: "pequeno", minVol: 1, maxVol: 20, preco: 78.5 },
      { tamanho: "médio", minVol: 1, maxVol: 15, preco: 138.0 },
      { tamanho: "grande", minVol: 1, maxVol: 8, preco: 195.0 },
      { tamanho: "extra", minVol: 1, maxVol: 3, preco: null },
    ],
    prazo: "3 dias úteis",
    obs: "Rastreamento em tempo real",
  },
  {
    id: 3,
    nome: "NorteLog",
    contato: "(11) 4002-8922",
    email: "operacoes@nortelog.com.br",
    responsavel: "Roberto Lima",
    regioes: ["São Paulo", "Ribeirão Preto", "Ourinhos", "Bauru", "Sorocaba"],
    tabela: [],
    prazo: "A combinar",
    obs: "Especializada em cargas especiais e fracionadas",
  },
  {
    id: 4,
    nome: "TransBrasil Cargas",
    contato: "(11) 99001-5544",
    email: "vendas@transbrasil.com.br",
    responsavel: "Fernanda Oliveira",
    regioes: ["Ourinhos", "Marília", "Presidente Prudente", "Campo Grande"],
    tabela: [
      { tamanho: "pequeno", minVol: 1, maxVol: 100, preco: 65.0 },
      { tamanho: "médio", minVol: 1, maxVol: 50, preco: 115.0 },
      { tamanho: "grande", minVol: 1, maxVol: 20, preco: 175.0 },
      { tamanho: "extra", minVol: 1, maxVol: 10, preco: 280.0 },
    ],
    prazo: "1 dia útil",
    obs: "Melhor custo-benefício para grandes volumes",
  },
  {
    id: 5,
    nome: "Ágil Express",
    contato: "(14) 98877-6655",
    email: "comercial@agilexpress.com.br",
    responsavel: "João Batista",
    regioes: ["Ourinhos", "Jacarezinho", "Santo André do Igapó"],
    tabela: [
      { tamanho: "pequeno", minVol: 1, maxVol: 5, preco: 95.0 },
      { tamanho: "médio", minVol: 1, maxVol: 5, preco: null },
    ],
    prazo: "Mesmo dia (pedidos até 10h)",
    obs: "Entrega expressa local",
  },
];

const STORAGE_KEY = "fretehub_carriers";

function loadCarriers() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialCarriers;
  } catch {
    return initialCarriers;
  }
}

function saveCarriers(carriers) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(carriers));
  } catch {}
}

export default function App() {
  const [carriers, setCarriersState] = useState(initialCarriers);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Olá! Sou seu assistente de cotação de frete. 📦\n\nMe diga o destino, tamanho e quantidade de volumes. Por exemplo:\n\n\"Frete para Ourinhos, tamanho médio, 3 volumes\"\n\"Cotação para Marília, carga grande, 10 volumes\"",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const [editingCarrier, setEditingCarrier] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    setCarriersState(loadCarriers());
  }, []);

  function setCarriers(updater) {
    setCarriersState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveCarriers(next);
      return next;
    });
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const consultarFrete = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    const carrierJson = JSON.stringify(carriers, null, 2);
    const systemPrompt = `Você é um assistente especializado em cotação de frete logístico.

O usuário vai solicitar uma cotação de frete descrevendo: destino, tamanho da carga e quantidade de volumes.

Você tem acesso ao seguinte banco de dados de transportadoras:
${carrierJson}

Sua tarefa:
1. Identificar destino, tamanho (pequeno/médio/grande/extra) e quantidade de volumes da mensagem do usuário
2. Filtrar transportadoras que atendem a região solicitada (busca case-insensitive, parcial)
3. Para cada transportadora que atende a região:
   - Verificar se há preço na tabela para o tamanho e volume solicitados
   - Se houver preço: mostrar valor, prazo e dados de contato
   - Se não houver preço: mostrar como "SEM PREÇO CADASTRADO" com dados de contato para solicitar cotação
4. Se nenhuma transportadora atender a região, informar isso e listar todas para contato manual

Responda SEMPRE em formato JSON válido com esta estrutura exata:
{
  "resumo": "texto resumindo o que foi solicitado",
  "destino": "cidade identificada",
  "tamanho": "tamanho identificado",
  "volumes": número,
  "resultados": [
    {
      "transportadora": "nome",
      "responsavel": "nome",
      "contato": "telefone",
      "email": "email",
      "preco": número ou null,
      "prazo": "prazo",
      "obs": "observações",
      "status": "COM_PRECO" | "SEM_PRECO" | "FORA_REGIAO"
    }
  ],
  "totalComPreco": número,
  "totalSemPreco": número
}

Não inclua texto fora do JSON. Não use markdown code blocks.`;

    try {
      const response = await fetch("/api/cotacao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: systemPrompt,
          messages: [{ role: "user", content: userMsg }],
        }),
      });

      const data = await response.json();
      const rawText = data.content?.map((c) => c.text || "").join("") || "";

      let parsed = null;
      try {
        parsed = JSON.parse(rawText.replace(/```json|```/g, "").trim());
      } catch {}

      setMessages((prev) => [...prev, { role: "assistant", content: rawText, parsed }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Erro ao consultar. Tente novamente.", parsed: null },
      ]);
    }
    setLoading(false);
  };

  const renderResult = (parsed) => {
    if (!parsed) return null;
    const comPreco = parsed.resultados?.filter((r) => r.status === "COM_PRECO") || [];
    const semPreco = parsed.resultados?.filter((r) => r.status === "SEM_PRECO") || [];
    const foraRegiao = parsed.resultados?.filter((r) => r.status === "FORA_REGIAO") || [];

    return (
      <div style={{ marginTop: 8 }}>
        <div style={s.resumoBox}>
          <span style={s.tagDestino}>📍 {parsed.destino}</span>
          <span style={s.tagTamanho}>📦 {parsed.tamanho}</span>
          <span style={s.tagVol}>🔢 {parsed.volumes} vol.</span>
        </div>

        {comPreco.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={s.sectionLabel}>✅ COM PREÇO DISPONÍVEL</div>
            {comPreco.map((r, i) => (
              <div key={i} style={s.cardPreco}>
                <div style={s.cardHeader}>
                  <span style={s.cardNome}>{r.transportadora}</span>
                  <span style={s.cardValor}>R$ {r.preco?.toFixed(2).replace(".", ",")}</span>
                </div>
                <div style={s.cardInfo}>
                  <span>👤 {r.responsavel}</span>
                  <span>📞 {r.contato}</span>
                  <span>✉️ {r.email}</span>
                </div>
                <div style={s.cardFooter}>
                  <span style={s.prazoTag}>⏱ {r.prazo}</span>
                  {r.obs && <span style={s.obsText}>{r.obs}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {semPreco.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={s.sectionLabelWarn}>⚠️ SEM PREÇO — SOLICITAR COTAÇÃO</div>
            {semPreco.map((r, i) => (
              <div key={i} style={s.cardSemPreco}>
                <div style={s.cardHeader}>
                  <span style={s.cardNome}>{r.transportadora}</span>
                  <span style={s.semPrecoTag}>Cotação necessária</span>
                </div>
                <div style={s.cardInfo}>
                  <span>👤 {r.responsavel}</span>
                  <span>📞 {r.contato}</span>
                  <span>✉️ {r.email}</span>
                </div>
                {r.obs && <div style={s.obsText}>{r.obs}</div>}
              </div>
            ))}
          </div>
        )}

        {foraRegiao.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <div style={s.sectionLabelMuted}>ℹ️ {foraRegiao.length} transportadora(s) fora da região</div>
          </div>
        )}
      </div>
    );
  };

  const CarrierForm = ({ carrier, onSave, onClose }) => {
    const [form, setForm] = useState(
      carrier || { nome: "", contato: "", email: "", responsavel: "", regioes: [], tabela: [], prazo: "", obs: "" }
    );
    const [regiaoInput, setRegiaoInput] = useState((carrier?.regioes || []).join(", "));

    return (
      <div style={s.modalOverlay}>
        <div style={s.modal}>
          <div style={s.modalHeader}>
            <span style={s.modalTitle}>{carrier ? "Editar Transportadora" : "Nova Transportadora"}</span>
            <button onClick={onClose} style={s.closeBtn}>✕</button>
          </div>
          <div style={s.formGrid}>
            {[["Nome da Empresa","nome"],["Telefone/WhatsApp","contato"],["E-mail","email"],["Responsável","responsavel"],["Prazo de Entrega","prazo"]].map(([label,key]) => (
              <div key={key} style={s.formGroup}>
                <label style={s.formLabel}>{label}</label>
                <input style={s.formInput} value={form[key]} onChange={(e) => setForm({...form,[key]:e.target.value})} placeholder={label} />
              </div>
            ))}
            <div style={s.formGroup}>
              <label style={s.formLabel}>Regiões Atendidas (separadas por vírgula)</label>
              <input style={s.formInput} value={regiaoInput} onChange={(e) => setRegiaoInput(e.target.value)} placeholder="Ourinhos, Marília, Bauru..." />
            </div>
            <div style={{...s.formGroup, gridColumn:"1 / -1"}}>
              <label style={s.formLabel}>Observações</label>
              <textarea style={{...s.formInput, minHeight:60, resize:"vertical"}} value={form.obs} onChange={(e) => setForm({...form,obs:e.target.value})} />
            </div>
          </div>
          <div style={{ marginTop: 8 }}>
            <div style={s.formLabel}>Tabela de Preços</div>
            {form.tabela.map((row, i) => (
              <div key={i} style={s.tabelaRow}>
                <select style={s.selectSmall} value={row.tamanho} onChange={(e) => { const t=[...form.tabela]; t[i]={...t[i],tamanho:e.target.value}; setForm({...form,tabela:t}); }}>
                  {["pequeno","médio","grande","extra"].map(sv => <option key={sv}>{sv}</option>)}
                </select>
                <input style={s.inputSmall} type="number" placeholder="V.min" value={row.minVol} onChange={(e) => { const t=[...form.tabela]; t[i]={...t[i],minVol:+e.target.value}; setForm({...form,tabela:t}); }} />
                <span style={{color:"#888",fontSize:12}}>a</span>
                <input style={s.inputSmall} type="number" placeholder="V.max" value={row.maxVol} onChange={(e) => { const t=[...form.tabela]; t[i]={...t[i],maxVol:+e.target.value}; setForm({...form,tabela:t}); }} />
                <span style={{color:"#888",fontSize:12}}>R$</span>
                <input style={s.inputSmall} type="number" placeholder="Preço" value={row.preco??""} onChange={(e) => { const t=[...form.tabela]; t[i]={...t[i],preco:e.target.value===""?null:+e.target.value}; setForm({...form,tabela:t}); }} />
                <button style={s.removeBtn} onClick={() => setForm({...form,tabela:form.tabela.filter((_,j)=>j!==i)})}>✕</button>
              </div>
            ))}
            <button style={s.addRowBtn} onClick={() => setForm({...form,tabela:[...form.tabela,{tamanho:"médio",minVol:1,maxVol:10,preco:null}]})}>+ Adicionar faixa de preço</button>
          </div>
          <div style={s.modalFooter}>
            <button style={s.cancelBtn} onClick={onClose}>Cancelar</button>
            <button style={s.saveBtn} onClick={() => onSave({...form,id:carrier?.id||Date.now(),regioes:regiaoInput.split(",").map(r=>r.trim()).filter(Boolean)})}>Salvar</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <style>{`* { box-sizing: border-box; margin: 0; padding: 0; } body { background: #0f1117; } @keyframes blink { 0%,80%,100%{opacity:0} 40%{opacity:1} }`}</style>
      <div style={s.root}>
        <div style={s.header}>
          <div style={s.headerLeft}>
            <div style={s.logo}>🚚</div>
            <div>
              <div style={s.headerTitle}>FreteHub</div>
              <div style={s.headerSub}>Sistema de Cotação Inteligente</div>
            </div>
          </div>
          <div style={s.tabs}>
            {["chat","transportadoras"].map(tab => (
              <button key={tab} style={{...s.tab,...(activeTab===tab?s.tabActive:{})}} onClick={() => setActiveTab(tab)}>
                {tab==="chat"?"💬 Cotação":"🏢 Transportadoras"}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "chat" && (
          <div style={s.chatLayout}>
            <div style={s.messageList}>
              {messages.map((msg, i) => (
                <div key={i} style={{...s.msgWrapper, justifyContent: msg.role==="user"?"flex-end":"flex-start"}}>
                  {msg.role==="assistant" && <div style={s.avatar}>🤖</div>}
                  <div style={{...s.bubble,...(msg.role==="user"?s.bubbleUser:s.bubbleBot)}}>
                    {msg.parsed ? renderResult(msg.parsed) : <span style={{whiteSpace:"pre-wrap"}}>{msg.content}</span>}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{...s.msgWrapper, justifyContent:"flex-start"}}>
                  <div style={s.avatar}>🤖</div>
                  <div style={{...s.bubble,...s.bubbleBot}}>
                    <div style={{display:"flex",gap:5,padding:"4px 0"}}>
                      {[0,1,2].map(i => <span key={i} style={{width:8,height:8,background:"#7a8099",borderRadius:"50%",display:"inline-block",animation:`blink 1.4s ${i*0.2}s infinite`}} />)}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <div style={s.inputRow}>
              <input style={s.chatInput} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key==="Enter" && consultarFrete()} placeholder='Ex: "Frete para Ourinhos, médio, 5 volumes"' />
              <button style={s.sendBtn} onClick={consultarFrete} disabled={loading}>{loading?"⏳":"➤"}</button>
            </div>
            <div style={s.hints}>
              {["Frete para Ourinhos, médio, 3 volumes","Cotação Marília, pequeno, 20 volumes","Grande para Bauru, 8 volumes"].map(hint => (
                <button key={hint} style={s.hintBtn} onClick={() => setInput(hint)}>{hint}</button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "transportadoras" && (
          <div style={s.carrierTab}>
            <div style={s.carrierHeader}>
              <span style={s.carrierCount}>{carriers.length} transportadoras cadastradas</span>
              <button style={s.addBtn} onClick={() => setShowAddForm(true)}>+ Nova Transportadora</button>
            </div>
            <div style={s.carrierGrid}>
              {carriers.map(c => (
                <div key={c.id} style={s.carrierCard}>
                  <div style={s.ccHeader}>
                    <span style={s.ccNome}>{c.nome}</span>
                    <button style={s.editBtn} onClick={() => setEditingCarrier(c)}>✏️</button>
                  </div>
                  <div style={s.ccInfo}>
                    <div>👤 {c.responsavel}</div>
                    <div>📞 {c.contato}</div>
                    <div>✉️ {c.email}</div>
                    <div>⏱ {c.prazo}</div>
                  </div>
                  <div style={s.ccRegioes}>
                    {c.regioes.map(r => <span key={r} style={s.regiaoPill}>{r}</span>)}
                  </div>
                  <div style={s.ccTabela}>
                    {c.tabela.length===0 ? <span style={s.semTabela}>Sem preços cadastrados</span> :
                      c.tabela.map((row,i) => (
                        <div key={i} style={s.tabelaItem}>
                          <span>{row.tamanho}</span>
                          <span style={{color:"#aaa",fontSize:11}}>{row.minVol}-{row.maxVol} vol</span>
                          <span style={s.precoItem}>{row.preco!=null?`R$ ${row.preco.toFixed(2)}`:"—"}</span>
                        </div>
                      ))
                    }
                  </div>
                  <button style={s.deleteBtn} onClick={() => setCarriers(prev => prev.filter(x => x.id!==c.id))}>Remover</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {editingCarrier && <CarrierForm carrier={editingCarrier} onSave={(u) => { setCarriers(prev => prev.map(c => c.id===u.id?u:c)); setEditingCarrier(null); }} onClose={() => setEditingCarrier(null)} />}
        {showAddForm && <CarrierForm carrier={null} onSave={(n) => { setCarriers(prev => [...prev,n]); setShowAddForm(false); }} onClose={() => setShowAddForm(false)} />}
      </div>
    </>
  );
}

const C = { bg:"#0f1117", surface:"#181c27", card:"#1e2335", border:"#2a2f45", accent:"#f5a623", green:"#2ecc71", greenDim:"#1a7a44", orange:"#e67e22", red:"#e74c3c", text:"#e8eaf0", muted:"#7a8099" };
const s = {
  root:{background:C.bg,minHeight:"100vh",fontFamily:"'DM Sans','Segoe UI',sans-serif",color:C.text,display:"flex",flexDirection:"column"},
  header:{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10},
  headerLeft:{display:"flex",alignItems:"center",gap:12},
  logo:{fontSize:28},
  headerTitle:{fontSize:18,fontWeight:700,color:C.accent},
  headerSub:{fontSize:11,color:C.muted,marginTop:1},
  tabs:{display:"flex",gap:6},
  tab:{background:"transparent",border:`1px solid ${C.border}`,color:C.muted,padding:"7px 16px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:500},
  tabActive:{background:C.accent,borderColor:C.accent,color:"#000",fontWeight:700},
  chatLayout:{flex:1,display:"flex",flexDirection:"column",maxWidth:780,width:"100%",margin:"0 auto",padding:"12px 16px"},
  messageList:{flex:1,overflowY:"auto",display:"flex",flexDirection:"column",gap:12,paddingBottom:8,minHeight:400,maxHeight:"calc(100vh - 220px)"},
  msgWrapper:{display:"flex",alignItems:"flex-end",gap:8},
  avatar:{fontSize:22,flexShrink:0},
  bubble:{maxWidth:"88%",borderRadius:14,padding:"12px 16px",fontSize:14,lineHeight:1.6},
  bubbleBot:{background:C.card,border:`1px solid ${C.border}`,borderBottomLeftRadius:4},
  bubbleUser:{background:C.accent,color:"#000",fontWeight:500,borderBottomRightRadius:4},
  inputRow:{display:"flex",gap:8,marginTop:8},
  chatInput:{flex:1,background:C.surface,border:`1px solid ${C.border}`,color:C.text,borderRadius:10,padding:"12px 16px",fontSize:14,outline:"none"},
  sendBtn:{background:C.accent,border:"none",color:"#000",width:48,height:48,borderRadius:10,fontSize:18,cursor:"pointer",fontWeight:700},
  hints:{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"},
  hintBtn:{background:"transparent",border:`1px solid ${C.border}`,color:C.muted,padding:"5px 10px",borderRadius:20,fontSize:11,cursor:"pointer"},
  resumoBox:{display:"flex",gap:6,flexWrap:"wrap",marginBottom:4},
  tagDestino:{background:"#1a3a5c",color:"#60b4ff",padding:"2px 10px",borderRadius:20,fontSize:12,fontWeight:600},
  tagTamanho:{background:"#2a1f3d",color:"#b794f4",padding:"2px 10px",borderRadius:20,fontSize:12,fontWeight:600},
  tagVol:{background:"#1a3020",color:"#68d391",padding:"2px 10px",borderRadius:20,fontSize:12,fontWeight:600},
  sectionLabel:{fontSize:11,fontWeight:700,color:C.green,letterSpacing:1,marginBottom:6,borderLeft:`3px solid ${C.green}`,paddingLeft:8},
  sectionLabelWarn:{fontSize:11,fontWeight:700,color:C.orange,letterSpacing:1,marginBottom:6,borderLeft:`3px solid ${C.orange}`,paddingLeft:8},
  sectionLabelMuted:{fontSize:11,color:C.muted,paddingLeft:8,marginTop:4},
  cardPreco:{background:"#0f2318",border:`1px solid ${C.greenDim}`,borderRadius:10,padding:"10px 12px",marginBottom:8},
  cardSemPreco:{background:"#1e1508",border:"1px solid #5a3a10",borderRadius:10,padding:"10px 12px",marginBottom:8},
  cardHeader:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6},
  cardNome:{fontWeight:700,fontSize:14,color:C.text},
  cardValor:{fontSize:18,fontWeight:800,color:C.green},
  semPrecoTag:{fontSize:11,background:"#5a3a10",color:C.orange,padding:"2px 8px",borderRadius:20},
  cardInfo:{display:"flex",gap:12,flexWrap:"wrap",fontSize:12,color:C.muted,marginBottom:4},
  cardFooter:{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginTop:4},
  prazoTag:{fontSize:11,background:C.border,color:C.text,padding:"2px 8px",borderRadius:20},
  obsText:{fontSize:11,color:C.muted,fontStyle:"italic"},
  carrierTab:{padding:"16px 20px",maxWidth:1100,margin:"0 auto",width:"100%"},
  carrierHeader:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16},
  carrierCount:{color:C.muted,fontSize:13},
  addBtn:{background:C.accent,border:"none",color:"#000",padding:"8px 18px",borderRadius:8,fontWeight:700,cursor:"pointer",fontSize:13},
  carrierGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:14},
  carrierCard:{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:14,display:"flex",flexDirection:"column",gap:8},
  ccHeader:{display:"flex",justifyContent:"space-between",alignItems:"flex-start"},
  ccNome:{fontWeight:700,fontSize:14,color:C.text,lineHeight:1.3},
  editBtn:{background:"transparent",border:"none",cursor:"pointer",fontSize:16},
  ccInfo:{fontSize:12,color:C.muted,display:"flex",flexDirection:"column",gap:3},
  ccRegioes:{display:"flex",flexWrap:"wrap",gap:4},
  regiaoPill:{background:"#1a2540",color:"#60b4ff",padding:"2px 8px",borderRadius:20,fontSize:11},
  ccTabela:{borderTop:`1px solid ${C.border}`,paddingTop:8,display:"flex",flexDirection:"column",gap:4},
  semTabela:{fontSize:11,color:C.muted,fontStyle:"italic"},
  tabelaItem:{display:"flex",justifyContent:"space-between",fontSize:12,color:C.muted},
  precoItem:{color:C.green,fontWeight:600},
  deleteBtn:{marginTop:4,background:"transparent",border:"1px solid #3a1f1f",color:C.red,borderRadius:6,padding:"4px 10px",fontSize:11,cursor:"pointer"},
  modalOverlay:{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16},
  modal:{background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,padding:20,width:"100%",maxWidth:600,maxHeight:"90vh",overflowY:"auto"},
  modalHeader:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16},
  modalTitle:{fontWeight:700,fontSize:16,color:C.text},
  closeBtn:{background:"transparent",border:"none",color:C.muted,fontSize:20,cursor:"pointer"},
  formGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10},
  formGroup:{display:"flex",flexDirection:"column",gap:4},
  formLabel:{fontSize:11,color:C.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5},
  formInput:{background:C.bg,border:`1px solid ${C.border}`,color:C.text,borderRadius:7,padding:"8px 10px",fontSize:13,outline:"none"},
  tabelaRow:{display:"flex",gap:6,alignItems:"center",marginBottom:6},
  selectSmall:{background:C.bg,border:`1px solid ${C.border}`,color:C.text,borderRadius:6,padding:"5px 6px",fontSize:12},
  inputSmall:{background:C.bg,border:`1px solid ${C.border}`,color:C.text,borderRadius:6,padding:"5px 6px",fontSize:12,width:70},
  removeBtn:{background:"transparent",border:"none",color:C.red,cursor:"pointer",fontSize:14},
  addRowBtn:{background:"transparent",border:`1px dashed ${C.border}`,color:C.muted,borderRadius:6,padding:"6px 12px",fontSize:12,cursor:"pointer",marginTop:4},
  modalFooter:{display:"flex",justifyContent:"flex-end",gap:8,marginTop:16},
  cancelBtn:{background:"transparent",border:`1px solid ${C.border}`,color:C.muted,padding:"8px 16px",borderRadius:8,cursor:"pointer"},
  saveBtn:{background:C.accent,border:"none",color:"#000",padding:"8px 20px",borderRadius:8,fontWeight:700,cursor:"pointer"},
};
