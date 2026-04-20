import React, { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:8000";

function App() {
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "technical",
    priority: "medium",
    status: "open",
  });

  // ================= FETCH TICKETS =================
  const fetchTickets = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/tickets/`);
      const data = await response.json();
      setTickets(data);
      setFilteredTickets(data);
      setError("");
    } catch {
      setError("Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // ================= SEARCH + FILTER =================
  useEffect(() => {
    let updated = tickets;

    if (statusFilter !== "all") {
      updated = updated.filter((t) => t.status === statusFilter);
    }

    if (searchTerm) {
      updated = updated.filter(
        (t) =>
          t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredTickets(updated);
  }, [searchTerm, statusFilter, tickets]);

  // ================= FORM HANDLING =================
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await fetch(`${API_URL}/api/tickets/create/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      fetchTickets();
      setForm({
        title: "",
        description: "",
        category: "technical",
        priority: "medium",
        status: "open",
      });
    } catch {
      setError("Ticket creation failed.");
    }
  };

  const updateStatus = async (id, newStatus) => {
    await fetch(`${API_URL}/api/tickets/${id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchTickets();
  };

  const deleteTicket = async (id) => {
    if (!window.confirm("Delete this ticket?")) return;
    await fetch(`${API_URL}/api/tickets/${id}/`, { method: "DELETE" });
    fetchTickets();
  };

  // ================= STATISTICS =================
  const openCount = tickets.filter((t) => t.status === "open").length;
  const progressCount = tickets.filter((t) => t.status === "in_progress").length;
  const closedCount = tickets.filter((t) => t.status === "closed").length;

  return (
    <div className="app">
      <div className="navbar">
        <h1>Support Ticket Dashboard</h1>
      </div>

      <div className="container">

        {error && <div className="error">{error}</div>}

        {/* ================= STAT CARDS ================= */}
        <div className="stats">
          <div className="stat-card violet">
            <h3>Open</h3>
            <p>{openCount}</p>
          </div>
          <div className="stat-card blue">
            <h3>In Progress</h3>
            <p>{progressCount}</p>
          </div>
          <div className="stat-card green">
            <h3>Closed</h3>
            <p>{closedCount}</p>
          </div>
        </div>

        {/* ================= SEARCH + FILTER ================= */}
        <div className="card filter-bar">
          <input
            type="text"
            placeholder="Search tickets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {/* ================= CREATE FORM ================= */}
        <div className="card">
          <h2>Create Ticket</h2>
          <form onSubmit={handleSubmit} className="form">
            <input
              name="title"
              placeholder="Ticket Title"
              value={form.title}
              onChange={handleChange}
              required
            />

            <textarea
              name="description"
              placeholder="Describe the issue..."
              value={form.description}
              onChange={handleChange}
              required
            />

            <div className="row">
              <select name="category" value={form.category} onChange={handleChange}>
                <option value="technical">Technical</option>
                <option value="billing">Billing</option>
                <option value="general">General</option>
              </select>

              <select name="priority" value={form.priority} onChange={handleChange}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              <select name="status" value={form.status} onChange={handleChange}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <button type="submit" className="btn primary">
              Create Ticket
            </button>
          </form>
        </div>

        {/* ================= TICKETS ================= */}
        <div className="card">
          <h2>All Tickets</h2>

          {loading ? (
            <p>Loading tickets...</p>
          ) : filteredTickets.length === 0 ? (
            <p>No tickets found.</p>
          ) : (
            filteredTickets.map((ticket) => (
              <div key={ticket.id} className="ticket fade-in">
                <div className="ticket-header">
                  <h3>{ticket.title}</h3>
                  <span className={`badge ${ticket.status}`}>
                    {ticket.status}
                  </span>
                </div>

                <p>{ticket.description}</p>

                <div className="meta">
                  <span>Category: {ticket.category}</span>
                  <span>Priority: {ticket.priority}</span>
                </div>

                <div className="actions">
                  {ticket.status === "open" && (
                    <button
                      className="btn small"
                      onClick={() => updateStatus(ticket.id, "in_progress")}
                    >
                      Mark In Progress
                    </button>
                  )}

                  {ticket.status === "in_progress" && (
                    <button
                      className="btn small"
                      onClick={() => updateStatus(ticket.id, "closed")}
                    >
                      Mark Closed
                    </button>
                  )}

                  <button
                    className="btn danger small"
                    onClick={() => deleteTicket(ticket.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}

export default App;