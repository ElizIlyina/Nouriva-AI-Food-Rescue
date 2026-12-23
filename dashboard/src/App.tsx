
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sprout, LayoutDashboard, MessageCircle, Package, Heart,
  ChartNoAxesCombined, Settings, Plus, PackageOpen, AlertTriangle,
  HandHeart, BrainCircuit, CheckCircle2, Clock3, ArrowRight,
  ChevronDown, Minus, Sparkles, ShieldCheck, RefreshCw,
  LoaderCircle, Leaf, Search, Boxes, CircleHelp, X, Globe,
} from "lucide-react";
import { api, type ApprovalStatus, type Donation, type ProcessDonationResponse } from "./services/api";
import "./App.css";

type Page = "Dashboard" | "AI Assistant" | "My Donations" | "Find Charity" | "Impact" | "Settings";

type FormData = {
  product_name: string;
  category: string;
  quantity_kg: string;
  expiry_date: string;
  donor_name: string;
  pickup_address: string;
  description: string;
};

const initialForm: FormData = {
  product_name: "",
  category: "dairy",
  quantity_kg: "",
  expiry_date: "",
  donor_name: "",
  pickup_address: "Dubai, UAE",
  description: "",
};

const nav = [
  { label: "Dashboard" as Page, icon: LayoutDashboard },
  { label: "AI Assistant" as Page, icon: MessageCircle },
  { label: "My Donations" as Page, icon: Package },
  { label: "Find Charity" as Page, icon: Heart },
  { label: "Impact" as Page, icon: ChartNoAxesCombined },
  { label: "Settings" as Page, icon: Settings },
];

const dateLabel = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const numberLabel = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);

const statusClass = (status: string) =>
  status.toLowerCase().replaceAll(" ", "-");

function App() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<FormData>(initialForm);
  const [result, setResult] = useState<ProcessDonationResponse | null>(null);
  const [approvalSubmitting, setApprovalSubmitting] = useState(false);
  const [approvalError, setApprovalError] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [activePage, setActivePage] = useState<Page>("Dashboard");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    const online = await api.checkHealth();
    setApiOnline(online);

    if (!online) {
      setDonations([]);
      setError("Backend unavailable. Start the FastAPI server and try again.");
      setLoading(false);
      return;
    }

    try {
      const data = await api.getDonations();
      setDonations(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load donations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totalKg = useMemo(
    () => donations.reduce((sum, item) => sum + Number(item.quantity_kg || 0), 0),
    [donations],
  );

  const distributedKg = useMemo(
    () => donations
      .filter((item) => item.status?.toLowerCase() === "distributed")
      .reduce((sum, item) => sum + Number(item.quantity_kg || 0), 0),
    [donations],
  );

  const availableCount = donations.filter(
    (item) => item.status?.toLowerCase() === "available",
  ).length;

  const matches = result?.analysis.charity_matches ?? [];

  const filteredDonations = donations.filter((item) => {
    const term = search.toLowerCase();
    const matchesSearch =
      item.product_name.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term) ||
      item.donor_name.toLowerCase().includes(term);
    const matchesStatus =
      statusFilter === "all" || item.status.toLowerCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const update = (key: keyof FormData, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function submitDonation(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    setResult(null);

    if (!form.product_name.trim() || !form.donor_name.trim()) {
      setFormError("Product name and donor name are required.");
      return;
    }
    if (!form.quantity_kg || Number(form.quantity_kg) <= 0) {
      setFormError("Enter a quantity greater than zero.");
      return;
    }
    if (!form.expiry_date) {
      setFormError("Please select the expiry date.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.processDonation({
        product_name: form.product_name.trim(),
        category: form.category,
        quantity_kg: Number(form.quantity_kg),
        expiry_date: new Date(form.expiry_date).toISOString(),
        donor_name: form.donor_name.trim(),
        pickup_address: form.pickup_address.trim(),
        description: form.description.trim() || undefined,
      });
      setResult(response);
      setForm(initialForm);
      setActivePage("AI Assistant");
      await refresh();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Donation processing failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function decideApproval(approvalStatus: Exclude<ApprovalStatus, "pending">) {
    if (!result || result.analysis.approval_status !== "pending" || approvalSubmitting) {
      return;
    }

    setApprovalSubmitting(true);
    setApprovalError("");

    try {
      const response = await api.updateAnalysisApproval(
        result.analysis.id,
        approvalStatus,
      );

      setResult((current) => {
        if (!current) return current;

        return {
          ...current,
          human_approval_required: response.human_approval_required,
          analysis: {
            ...current.analysis,
            approval_status: response.approval_status,
            human_approval_required: response.human_approval_required,
          },
        };
      });
    } catch (e) {
      setApprovalError(
        e instanceof Error ? e.message : "Could not save the approval decision.",
      );
    } finally {
      setApprovalSubmitting(false);
    }
  }

  const pageSubtitle: Record<Page, string> = {
    Dashboard: "Your food rescue operations at a glance.",
    "AI Assistant": "Intelligent decision support for safer food redistribution.",
    "My Donations": "Manage and track your surplus food donations.",
    "Find Charity": "Explore organizations suggested by the latest AI analysis.",
    Impact: "Measure the food recorded in your rescue workflow.",
    Settings: "Manage your organization profile and workspace preferences.",
  };

  function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
      <div className="page-heading">
        <div>
          <div className="page-eyebrow"><Leaf size={14} /> SUSTAINABLE FOOD MANAGEMENT</div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className={`connection-pill ${apiOnline ? "online" : "offline"}`}>
          <span /> {apiOnline ? "API connected" : "API offline"}
        </div>
      </div>
    );
  }

  function renderDonationForm() {
    return (
      <section className="white-card donation-card">
        <div className="card-title">
          <div className="title-icon"><Plus size={19} /></div>
          <div>
            <h2>Add Food Donation</h2>
            <p>Help us turn surplus food into hope</p>
          </div>
        </div>
        <form onSubmit={submitDonation}>
          <div className="form-grid">
            <label>
              Product Name *
              <input value={form.product_name} onChange={(e) => update("product_name", e.target.value)} placeholder="e.g. Fresh Milk" required />
            </label>
            <label>
              Category *
              <select value={form.category} onChange={(e) => update("category", e.target.value)}>
                <option value="dairy">Dairy</option>
                <option value="meat">Meat</option>
                <option value="fish">Fish & seafood</option>
                <option value="fruits">Fruits</option>
                <option value="vegetables">Vegetables</option>
                <option value="bakery">Bakery</option>
                <option value="frozen">Frozen</option>
                <option value="canned">Canned</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>
              Quantity (kg) *
              <input type="number" min="0.01" step="0.01" value={form.quantity_kg} onChange={(e) => update("quantity_kg", e.target.value)} placeholder="50" required />
            </label>
            <label>
              Expiry Date *
              <input type="datetime-local" value={form.expiry_date} onChange={(e) => update("expiry_date", e.target.value)} required />
            </label>
            <label className="full-field">
              Pickup Address *
              <input value={form.pickup_address} onChange={(e) => update("pickup_address", e.target.value)} placeholder="Dubai, UAE" required />
            </label>
            <label className="full-field">
              Donor *
              <input value={form.donor_name} onChange={(e) => update("donor_name", e.target.value)} placeholder="Supermarket / restaurant name" required />
            </label>
            <label className="full-field">
              Description (optional)
              <input value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Additional information..." />
            </label>
          </div>
          {formError && <div className="form-error">{formError}</div>}
          <button className="analyze-button" disabled={submitting}>
            {submitting
              ? <><LoaderCircle className="spin" size={16} /> Analyzing...</>
              : <><Sparkles size={16} /> Analyze with AI <ArrowRight size={16} /></>}
          </button>
        </form>
      </section>
    );
  }

  function DonationsTable({ items }: { items: Donation[] }) {
    if (loading) return <div className="empty-table"><LoaderCircle className="spin" /> Loading donations...</div>;
    if (!items.length) return (
      <div className="empty-state">
        <PackageOpen size={34} />
        <strong>No donations found</strong>
        <span>Donations received from the API will appear here.</span>
      </div>
    );
    return (
      <div className="donation-table-wrap">
        <table className="donation-table">
          <thead>
            <tr><th>Product</th><th>Category</th><th>Quantity</th><th>Expiry date</th><th>Status</th></tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.product_name}</strong><small>#{item.id} · {item.donor_name}</small></td>
                <td>{item.category}</td>
                <td>{numberLabel(Number(item.quantity_kg))} kg</td>
                <td>{dateLabel(item.expiry_date)}</td>
                <td><span className={`table-status ${statusClass(item.status)}`}>{item.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function DashboardPage() {
    return (
      <>
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-eyebrow"><Leaf size={14} /> SMART FOOD REDISTRIBUTION</div>
            <h1>Together against<br />food waste in UAE</h1>
            <p>Connecting surplus food with communities across the UAE</p>
          </div>
        </section>

        <div className="overview-grid">
          <div className="overview-card">
            <div className="overview-icon green"><PackageOpen /></div>
            <span>Total donations</span>
            <strong>{loading ? "—" : donations.length}</strong>
            <small>Records in your database</small>
          </div>
          <div className="overview-card">
            <div className="overview-icon mint"><Boxes /></div>
            <span>Food listed</span>
            <strong>{loading ? "—" : `${numberLabel(totalKg)} kg`}</strong>
            <small>Total recorded quantity</small>
          </div>
          <div className="overview-card">
            <div className="overview-icon amber"><Clock3 /></div>
            <span>Available donations</span>
            <strong>{loading ? "—" : availableCount}</strong>
            <small>Current available status</small>
          </div>
          <div className="overview-card">
            <div className="overview-icon coral"><HandHeart /></div>
            <span>Distributed food</span>
            <strong>{loading ? "—" : `${numberLabel(distributedKg)} kg`}</strong>
            <small>Recorded as distributed</small>
          </div>
        </div>

        <div className="dashboard-content-grid">
          <div className="dashboard-primary">
            <div className="section-heading page-section-heading">
              <div><h2>Donation workspace</h2><p>Create a donation and run the AI assessment.</p></div>
              <button className="soft-button" onClick={() => setShowForm((v) => !v)}>
                {showForm ? <><X size={15} /> Hide form</> : <><Plus size={15} /> Add donation</>}
              </button>
            </div>
            {showForm && renderDonationForm()}
            <section className="white-card recent-card">
              <div className="section-heading">
                <div><h2>Recent donations</h2><p>Latest records retrieved from your database.</p></div>
                <button className="view-button" onClick={() => void refresh()}>Refresh <RefreshCw size={13} /></button>
              </div>
              {DonationsTable({ items: donations.slice(0, 6) })}
              <button className="text-link" onClick={() => setActivePage("My Donations")}>View all donations <ArrowRight size={14} /></button>
            </section>
          </div>
          <aside className="workflow-card">
            <div className="workflow-heading"><div><span>HOW IT WORKS</span><h2>Food rescue workflow</h2><p>From surplus to community impact, with a human in control.</p></div><Sprout size={24} /></div>
            {[
              { n: "01", icon: PackageOpen, title: "Add surplus food", desc: "Submit food and expiry details.", color: "green" },
              { n: "02", icon: BrainCircuit, title: "AI risk analysis", desc: "Estimate urgency and spoilage risk.", color: "amber" },
              { n: "03", icon: Heart, title: "Charity matching", desc: "Find potential receiving partners.", color: "blue" },
              { n: "04", icon: ShieldCheck, title: "Human review", desc: "Verify before arranging collection.", color: "coral" },
            ].map((step) => {
              const Icon = step.icon;
              return <div className="workflow-step" key={step.n}><div className={`workflow-step-icon ${step.color}`}><Icon size={18} /></div><div><small>STEP {step.n}</small><strong>{step.title}</strong><span>{step.desc}</span></div><ArrowRight size={15} /></div>;
            })}
            <div className="workflow-note"><ShieldCheck size={16} /> AI output is decision support, not food safety certification.</div>
          </aside>
        </div>
      </>
    );
  }

  function AssistantPage() {
    return (
      <div className="page-stack">
        {PageHeader({ title: "AI Control Center", subtitle: pageSubtitle["AI Assistant"] })}
        <section className="ai-intro-card">
          <div className="ai-intro-copy">
            <span><Sparkles size={15} /> FOOD RESCUE INTELLIGENCE</span>
            <h2>Smarter decisions.<br />Less food waste.</h2>
            <p>Review risk assessments and potential charity matches generated by the food rescue API.</p>
          </div>
          <div className="ai-visual"><BrainCircuit size={76} /><span>AI</span></div>
        </section>
        <div className="workflow-grid">
          {[
            { icon: PackageOpen, title: "Food intake", desc: "Donation details submitted to the API.", color: "green", state: result ? "Completed" : "Waiting for donation" },
            { icon: BrainCircuit, title: "Risk analysis", desc: "Risk score, urgency and recommended action.", color: "amber", state: result ? "Completed" : "Not run yet" },
            { icon: Heart, title: "Charity matching", desc: "Potential organizations and available capacity.", color: "blue", state: result ? `${matches.length} potential matches` : "Not run yet" },
            {
              icon: ShieldCheck,
              title: "Human approval",
              desc: "A person must verify the recommendation.",
              color: "coral",
              state: !result
                ? "Waiting for analysis"
                : result.analysis.approval_status === "pending"
                  ? "Pending human review"
                  : result.analysis.approval_status === "approved"
                    ? "Approved"
                    : "Rejected",
            },
          ].map((step) => {
            const Icon = step.icon;
            return <div className="workflow-tile" key={step.title}><div className={`workflow-step-icon ${step.color}`}><Icon size={21} /></div><h3>{step.title}</h3><p>{step.desc}</p><span>{step.state}</span></div>;
          })}
        </div>
        {result ? (
          <section className="white-card">
            <div className="section-heading"><div><h2>Latest AI assessment</h2><p>Returned by the food rescue API in this session.</p></div><span className="completed"><CheckCircle2 size={14} /> Completed</span></div>
            <div className="assessment-grid">
              <div className="assessment-metric"><span>Risk score</span><strong>{result.analysis.risk_score}%</strong></div>
              <div className="assessment-metric"><span>Risk level</span><strong className={`risk-text ${result.analysis.risk_level.toLowerCase()}`}>{result.analysis.risk_level}</strong></div>
              <div className="assessment-metric"><span>Urgency</span><strong>{result.analysis.urgency}</strong></div>
              <div className="assessment-metric"><span>Time remaining</span><strong>{numberLabel(result.analysis.hours_remaining)} h</strong></div>
            </div>
            <div className="recommended"><CheckCircle2 size={18} /><div><strong>Recommended action</strong><p>{result.analysis.recommended_action}</p></div></div>
            <div className="approval-review">
              <div className="section-heading">
                <div>
                  <h2>Human review</h2>
                  <p>Review the AI recommendation before proceeding.</p>
                </div>
                <span className="match-count">
                  {result.analysis.approval_status === "pending"
                    ? "Pending"
                    : result.analysis.approval_status === "approved"
                      ? "Approved"
                      : "Rejected"}
                </span>
              </div>

              {result.analysis.approval_status === "pending" ? (
                <div className="approval-actions">
                  <button
                    type="button"
                    className="analyze-button"
                    disabled={approvalSubmitting}
                    onClick={() => void decideApproval("approved")}
                  >
                    {approvalSubmitting
                      ? <><LoaderCircle className="spin" size={16} /> Saving...</>
                      : <><CheckCircle2 size={16} /> Approve recommendation</>}
                  </button>
                  <button
                    type="button"
                    className="soft-button"
                    disabled={approvalSubmitting}
                    onClick={() => void decideApproval("rejected")}
                  >
                    <X size={15} /> Reject
                  </button>
                </div>
              ) : (
                <p className="muted-copy">
                  Decision recorded: {result.analysis.approval_status}.
                  This analysis can no longer be changed.
                </p>
              )}

              {approvalError && <div className="form-error">{approvalError}</div>}
            </div>
            <p className="disclaimer"><CircleHelp size={15} /> Assessment is a preliminary decision-support estimate. It is not a food safety certificate.</p>
          </section>
        ) : (
          <section className="white-card empty-analysis-card"><BrainCircuit size={38} /><h2>No AI assessment yet</h2><p>Run an assessment by submitting a donation. The returned analysis will appear here.</p><button className="analyze-button" onClick={() => setActivePage("Dashboard")}><Plus size={16} /> Create a donation</button></section>
        )}
        {result && <section className="white-card"><div className="section-heading"><div><h2>Potential charity matches</h2><p>Suggestions returned by the latest analysis.</p></div><span className="match-count">{matches.length} matches</span></div>{CharityResults()}</section>}
      </div>
    );
  }

  function CharityResults() {
    if (!matches.length) return <div className="empty-state"><Heart size={30} /><strong>No matches returned</strong><span>The API did not return potential charity matches for this donation.</span></div>;
    return <div className="new-charity-list">{matches.map((match) => <div className="new-charity-row" key={match.organization_id}><div className="charity-symbol"><HandHeart size={20} /></div><div className="charity-details"><strong>{match.organization_name}</strong><span>{match.city} · Capacity {numberLabel(match.available_capacity_kg)} kg</span><small>{match.reason}</small></div><div className="match-score">{match.match_score}%<small>match score</small></div></div>)}</div>;
  }

  function DonationsPage() {
    return <div className="page-stack">{PageHeader({ title: "My Donations", subtitle: pageSubtitle["My Donations"] })}<section className="white-card"><div className="donation-tools"><label className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products, categories or donors..." /></label><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="collected">Collected</option><option value="distributed">Distributed</option><option value="cancelled">Cancelled</option><option value="expired">Expired</option></select><button className="soft-button" onClick={() => void refresh()}><RefreshCw size={15} /> Refresh</button></div><div className="section-heading donations-summary"><div><h2>Donation records</h2><p>{loading ? "Loading records..." : `${filteredDonations.length} of ${donations.length} records`}</p></div><button className="soft-button" onClick={() => setActivePage("Dashboard")}><Plus size={15} /> Add donation</button></div>{DonationsTable({ items: filteredDonations })}</section></div>;
  }

  function CharityPage() {
    return <div className="page-stack">{PageHeader({ title: "Find Charity", subtitle: pageSubtitle["Find Charity"] })}<section className="charity-hero"><div><span><Heart size={15} /> FOOD REDISTRIBUTION NETWORK</span><h2>Good food deserves<br />a second chance.</h2><p>Potential matches are generated when a donation is analyzed. Review capacity and suitability before making arrangements.</p></div><HandHeart size={74} /></section><section className="white-card"><div className="section-heading"><div><h2>Suggested organizations</h2><p>{result ? "Potential matches from your latest AI assessment." : "No AI matching results are available yet."}</p></div><span className="match-count">{matches.length} found</span></div>{CharityResults()}<p className="disclaimer"><CircleHelp size={15} /> Matching is preliminary. Organization availability, food requirements and collection logistics must be verified independently. Demo seed organizations are not confirmed partners.</p></section></div>;
  }

  function ImpactPage() {
    const distributedCount = donations.filter((d) => d.status.toLowerCase() === "distributed").length;
    return <div className="page-stack">{PageHeader({ title: "Your Impact", subtitle: pageSubtitle.Impact })}<div className="impact-banner"><div><span><Sprout size={15} /> EVERY DONATION MATTERS</span><h2>Small actions.<br />Meaningful change.</h2><p>Impact figures below are calculated from records currently returned by your API.</p></div><Leaf size={80} /></div><div className="overview-grid impact-metrics"><div className="overview-card"><div className="overview-icon green"><Package /></div><span>Total donations</span><strong>{loading ? "—" : donations.length}</strong><small>Database records</small></div><div className="overview-card"><div className="overview-icon mint"><Boxes /></div><span>Total food listed</span><strong>{loading ? "—" : `${numberLabel(totalKg)} kg`}</strong><small>Recorded quantity</small></div><div className="overview-card"><div className="overview-icon amber"><HandHeart /></div><span>Distributed food</span><strong>{loading ? "—" : `${numberLabel(distributedKg)} kg`}</strong><small>Marked distributed in API</small></div><div className="overview-card"><div className="overview-icon coral"><CheckCircle2 /></div><span>Distributed donations</span><strong>{loading ? "—" : distributedCount}</strong><small>Records marked distributed</small></div></div><section className="white-card"><h2>Donation status overview</h2><p className="muted-copy">Counts based on current donation records.</p><div className="status-breakdown">{["available", "reserved", "collected", "distributed", "cancelled", "expired"].map((status) => { const count = donations.filter((d) => d.status.toLowerCase() === status).length; const percent = donations.length ? (count / donations.length) * 100 : 0; return <div className="status-line" key={status}><div><span>{status}</span><strong>{loading ? "—" : count}</strong></div><div className="status-track"><span style={{ width: `${percent}%` }} /></div></div>; })}</div><p className="disclaimer"><CircleHelp size={15} /> No CO₂ savings or meals-served estimates are displayed because the current API does not provide verified conversion data.</p></section></div>;
  }

  function SettingsPage() {
    return <div className="page-stack">{PageHeader({ title: "Settings", subtitle: pageSubtitle.Settings })}<section className="settings-card"><div className="settings-avatar"><Sprout size={30} /></div><div><span>WORKSPACE</span><h2>Food Partner</h2><p>Organization profile and application preferences.</p></div></section><section className="white-card settings-section"><h2>Workspace information</h2><p className="muted-copy">These details are not yet connected to a user account API.</p><label>Workspace name<input defaultValue="Food Partner" /></label><label>Default location<input defaultValue="Dubai, UAE" /></label><label>Preferred language<select defaultValue="en"><option value="en">English</option><option value="ar">العربية</option><option value="ru">Русский</option></select></label><div className="settings-info"><ShieldCheck size={17} /> Profile editing and account persistence will be connected after authentication is implemented.</div></section><section className="white-card settings-section"><h2>Connection</h2><div className="connection-row"><span>FastAPI backend</span><strong className={apiOnline ? "positive-text" : "negative-text"}>{apiOnline ? "Connected" : "Offline"}</strong></div><div className="connection-row"><span>API base URL</span><code>{import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"}</code></div><button className="soft-button" onClick={() => void refresh()}><RefreshCw size={15} /> Test connection</button></section></div>;
  }


function AssistantPanel() {
  return (
    <aside className={`assistant ${assistantOpen ? "expanded" : "collapsed"}`}>
      {assistantOpen ? (
        <>
          <div className="assistant-top">
            <div className="assistant-brand">
              <div>
                <Sparkles size={19} />
              </div>
              <section>
                <strong>AI Assistant</strong>
                <span>Your smart food rescue companion</span>
              </section>
            </div>

            <button
              onClick={() => setAssistantOpen(false)}
              aria-label="Collapse assistant"
            >
              <Minus size={17} />
            </button>
          </div>

          <div className="assistant-content">
            <div className="assistant-welcome">
              <div className="assistant-welcome-icon">
                <img
                  src="/favicon.png"
                  alt="Nouriva AI"
                  className="assistant-welcome-logo"
                />
              </div>

              <h3>
                {result ? "Assessment completed" : "Welcome, Food Partner"}
              </h3>

              <p>
                {result
                  ? `Latest assessment: ${result.analysis.risk_level} risk. ${matches.length} potential charity matches returned.`
                  : "I can help you understand the food rescue workflow. Start by adding a donation to receive an AI assessment."}
              </p>

              {result && (
                <div className="assistant-mini-result">
                  <strong>Latest risk score</strong>
                  <b>{result.analysis.risk_score}%</b>
                  <span>{result.analysis.recommended_action}</span>
                </div>
              )}

              <div className="assistant-tip">
                <CheckCircle2 size={16} />
                <span>Always enter an accurate expiry date.</span>
              </div>

              <div className="assistant-tip">
                <CheckCircle2 size={16} />
                <span>Verify storage and handling conditions.</span>
              </div>

              <button
                className="assistant-page-link"
                onClick={() => setActivePage("AI Assistant")}
              >
                Open AI Control Center
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="assistant-confirm">
              <ShieldCheck size={16} />
              <span>Human review is required before action.</span>
            </div>

            <div className="assistant-input">
              <span>Guidance uses available API data</span>
              <button disabled title="Conversational AI is not connected">
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <button
          className="assistant-rail"
          onClick={() => setAssistantOpen(true)}
        >
          <Sparkles size={19} />
          <span>AI Assistant</span>
          <ChevronDown size={16} />
        </button>
      )}
    </aside>
  );
}

  return (
    <div className={`food-app ${assistantOpen ? "" : "assistant-hidden"}`}>
      <aside className="sidebar">
        <div className="logo"><div className="logo-icon">
  <img src="/favicon.png" alt="Nouriva AI" /> </div><div><strong>Nouriva AI</strong><span>Less Food Waste.<br />More Good.</span></div></div>
   <nav className="side-nav">{nav.map(({ label, icon: Icon }) => <button key={label} className={activePage === label ? "selected" : ""} onClick={() => setActivePage(label)}><Icon size={18} /><span>{label}</span></button>)}</nav>
        <div className="sidebar-photo"><div className="sidebar-photo-caption">Sustainable future<br />starts today.</div></div>
        <div className="sidebar-bottom"><span><Globe size={14} /> EN · UAE</span><small>Food Partner Workspace</small></div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar"><div className="breadcrumbs">Workspace <span>›</span> <strong>{activePage}</strong></div><div className="topbar-actions"><div className={`connection-pill ${apiOnline ? "online" : "offline"}`}><span /> {apiOnline ? "API connected" : "API offline"}</div><button className="topbar-icon" onClick={() => void refresh()} title="Refresh data"><RefreshCw size={17} /></button><div className="profile-chip">FP</div></div></header>
        {error && <div className="api-error"><AlertTriangle size={17} />{error}<button onClick={() => void refresh()}>Retry</button></div>}
        {activePage === "Dashboard" && DashboardPage()}
        {activePage === "AI Assistant" && AssistantPage()}
        {activePage === "My Donations" && DonationsPage()}
        {activePage === "Find Charity" && CharityPage()}
        {activePage === "Impact" && ImpactPage()}
        {activePage === "Settings" && SettingsPage()}
        <footer className="dashboard-footer"><span>AI Food Rescue · UAE</span><span>AI recommendations are decision support, not food safety certification.</span></footer>
      </main>
      <AssistantPanel />
    </div>
  );
}

export default App;
