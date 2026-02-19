import React, { useEffect, useState } from "react";
import "./App.css";

function App() {
  const API_URL = "http://localhost:8000";

  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState("");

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
      const res = await fetch(`${API_URL}/api/tickets/`);
      const data = await res.json();
      setTickets(data);
      setError("");
    } catch {
      setError("Cannot connect to backend.");
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // ================= HANDLE INPUT =================
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ================= CREATE TICKET =================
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

      setError("");
    } catch {
      setError("Cannot connect to backend.");
    }
  };

  // ================= UPDATE STATUS =================
  const updateStatus = async (id, newStatus) => {
    await fetch(`${API_URL}/api/tickets/${id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchTickets();
  };

  // ================= DELETE TICKET =================
  const deleteTicket = async (id) => {
    if (!window.confirm("Delete this ticket?")) return;

    await fetch(`${API_URL}/api/tickets/${id}/`, {
      method: "DELETE",
    });
    fetchTickets();
  };

  return (
    <div className="app">

      {/* NAVBAR */}
      <div className="navbar">
        <h1>Support Ticket Dashboard</h1>
      </div>

      <div className="container">

        {error && <div className="error">{error}</div>}

        {/* CREATE FORM */}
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

        {/* TICKETS */}
        <div className="card">
          <h2>All Tickets</h2>

          {tickets.length === 0 ? (
            <p>No tickets available.</p>
          ) : (
            tickets.map((ticket) => (
              <div key={ticket.id} className="ticket">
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
