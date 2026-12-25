
import React, { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import {
  api,
  clearSession,
  getToken,
  getUser,
  setSession,
} from "./api";

function Shell({ children }) {
  const user = getUser();
  const navigate = useNavigate();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          People<span>Portal</span>
        </div>
        <nav>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/users">User list</Link>
          {user?.role === "admin" && (
            <Link to="/users/new">Add user</Link>
          )}
        </nav>
        <div className="side-bottom">
          <small>
            {user?.name}
            <br />
            {user?.role}
          </small>
          <button
            className="ghost"
            onClick={() => {
              clearSession();
              navigate("/login");
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <span className="eyebrow">AWS deployment learning project</span>
            <h1>People & Files Portal</h1>
          </div>
          <span className="avatar">
            {user?.name?.[0]?.toUpperCase() || "U"}
          </span>
        </header>
        {children}
      </main>
    </div>
  );
}

function Protected({ children, admin = false }) {
  const user = getUser();

  if (!getToken() || !user) {
    return <Navigate to="/login" replace />;
  }

  if (admin && user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Shell>{children}</Shell>;
}

// function AuthLayout({ title, subtitle, children, animation = false }) {
//   return (
//     <div className={`auth-wrap ${animation ? "signup-wrap" : ""}`}>
//       <div className="auth-brand">
//         People<span>Portal</span>
//       </div>

//       {animation && (
//         <div className="signup-animation">
//           <DotLottieReact
//             src="/animations/santa-claus.lottie"
//             autoplay
//             loop
//           />
//         </div>
//       )}

//       <div className="auth-card">
//         <span className="eyebrow">ACCOUNT ACCESS</span>
//         <h1>{title}</h1>
//         <p className="muted">{subtitle}</p>
//         {children}
//       </div>

//       <p className="muted tiny">
//         Full-stack AWS learning application
//       </p>
//     </div>
//   );
// }


// function AuthLayout({ title, subtitle, children }) {
//   return (
//     <div className="auth-wrap auth-split">
//       <div className="auth-brand">
//         People<span>Portal</span>
//       </div>

//       <div className="auth-content">
//         <div className="auth-animation">
//           <DotLottieReact
//             src="/animations/christmas-sleigh.lottie"
//             autoplay
//             loop
//           />
//         </div>

//         <div className="auth-card">
//           <span className="eyebrow">ACCOUNT ACCESS</span>
//           <h1>{title}</h1>
//           <p className="muted">{subtitle}</p>
//           {children}
//         </div>
//       </div>

//       <p className="muted tiny auth-footer">
//         Full-stack AWS learning application
//       </p>
//     </div>
//   );
// }



function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-wrap auth-split">
      <div className="auth-brand">
        People<span>Portal</span>
      </div>

      <div className="auth-content">

        {/* Left side: Christmas sleigh */}
        <div className="auth-animation">
          <DotLottieReact
            src="/animations/christmas-sleigh.lottie"
            autoplay
            loop
          />
        </div>

        {/* Right side: Santa + form */}
        <div className="auth-right">

          <div className="auth-santa">
            <DotLottieReact
              src="/animations/santa-claus.lottie"
              autoplay
              loop
            />
          </div>

          <div className="auth-card">
            <span className="eyebrow">ACCOUNT ACCESS</span>
            <h1>{title}</h1>
            <p className="muted">{subtitle}</p>
            {children}
          </div>

        </div>
      </div>

      <p className="muted tiny auth-footer">
        Full-stack AWS learning application
      </p>
    </div>
  );
}


function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify(form),
      });

      setSession(data.token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage users and their documents."
    >
      <form onSubmit={submit}>
        <Field
          label="Email"
          type="email"
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
        />
        <Field
          label="Password"
          type="password"
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
        />
        <Error text={error} />
        <button className="primary full" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="auth-foot">
        New here? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

function Signup() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const data = await api("/auth/signup", {
        method: "POST",
        body: JSON.stringify(form),
      });

      setSession(data.token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="The first registered account becomes the administrator."
      animation
    >
      <form onSubmit={submit}>
        <Field
          label="Full name"
          value={form.name}
          onChange={(v) => setForm({ ...form, name: v })}
        />
        <Field
          label="Email"
          type="email"
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
        />
        <Field
          label="Password (10+ characters)"
          type="password"
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
        />
        <Error text={error} />
        <button className="primary full" disabled={busy}>
          {busy ? "Creating..." : "Create account"}
        </button>
      </form>

      <p className="auth-foot">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}

function Dashboard() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/users")
      .then((d) => setUsers(d.users))
      .catch((e) => setError(e.message));
  }, []);

  const files = users.reduce(
    (sum, u) => sum + Number(u.file_count),
    0
  );

  return (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h2>Good to see you, {getUser()?.name}.</h2>
          <p className="muted">
            A simple operational view of your user and document workspace.
          </p>
        </div>
        <Link className="primary link-button" to="/users/new">
          ＋ Add user
        </Link>
      </div>

      <div className="stats">
        <Stat label="Total users" value={users.length} note="Registered accounts" />
        <Stat label="Uploaded files" value={files} note="Documents stored" />
        <Stat label="Your access" value={getUser()?.role} note="Current account role" />
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Recent users</h3>
            <p className="muted">Latest accounts in the system</p>
          </div>
          <Link to="/users">View all users →</Link>
        </div>
        {error ? <Error text={error} /> : <UserTable users={users.slice(0, 5)} />}
      </section>

      <section className="note">
        <strong>Operations tip</strong>
        <p>
          API request logs are written by the backend. The
          <code> /api/health/metrics </code>
          endpoint exposes process memory and CPU counters for local inspection.
          We'll later ship logs and host metrics to CloudWatch.
        </p>
      </section>
    </>
  );
}

function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function UserTable({ users }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Files</th>
            <th>Created</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td><strong>{u.name}</strong></td>
              <td>{u.email}</td>
              <td><span className="pill">{u.role}</span></td>
              <td>{u.file_count}</td>
              <td>{new Date(u.created_at).toLocaleDateString()}</td>
              <td><Link to={`/users/${u.id}/files`}>Files →</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!users.length && <p className="empty">No users found yet.</p>}
    </div>
  );
}

function Users() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/users")
      .then((d) => setUsers(d.users))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">DIRECTORY</span>
          <h2>Users</h2>
          <p className="muted">Manage accounts and user-related files.</p>
        </div>
        {getUser()?.role === "admin" && (
          <Link className="primary link-button" to="/users/new">
            ＋ Add user
          </Link>
        )}
      </div>
      <section className="panel">
        <UserTable users={users} />
        {error && <Error text={error} />}
      </section>
    </>
  );
}

function AddUser() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      await api("/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSuccess("User created successfully.");
      setTimeout(() => navigate("/users"), 700);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">USER MANAGEMENT</span>
          <h2>Add user</h2>
          <p className="muted">Create an account for a team member.</p>
        </div>
      </div>

      <section className="panel form-panel">
        <form onSubmit={submit}>
          <Field label="Full name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Field label="Temporary password (10+ characters)" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} />

          <label className="field">
            <span>Role</span>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </label>

          <Error text={error} />
          {success && <p className="success">{success}</p>}
          <button className="primary">Create user</button>
        </form>
      </section>
    </>
  );
}

function UserFiles() {
  const { id } = useParams();
  const [files, setFiles] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    try {
      const [u, f] = await Promise.all([
        api(`/users/${id}`),
        api(`/files/users/${id}`),
      ]);
      setUser(u.user);
      setFiles(f.files);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function upload(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const file = e.target.file.files[0];
    if (!file) return setError("Choose a file first.");

    const data = new FormData();
    data.append("file", file);

    try {
      await api(`/files/users/${id}`, {
        method: "POST",
        body: data,
      });
      setSuccess("File uploaded.");
      e.target.reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">DOCUMENTS</span>
          <h2>{user ? `${user.name}'s files` : "User files"}</h2>
          <p className="muted">Upload and review files associated with this user.</p>
        </div>
        <Link to="/users">← Back to users</Link>
      </div>

      <section className="panel">
        <h3>Upload a file</h3>
        <p className="muted">
          Allowed: PDF, PNG, JPEG, TXT and DOCX. Maximum 10 MB.
        </p>

        {getUser()?.role === "admin" ? (
          <form onSubmit={upload} className="upload-form">
            <input
              name="file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.docx"
              required
            />
            <button className="primary">Upload file</button>
          </form>
        ) : (
          <p className="muted">Only administrators can upload files.</p>
        )}

        <Error text={error} />
        {success && <p className="success">{success}</p>}
        <hr />

        <h3>Uploaded files</h3>
        {files.length ? (
          <ul className="file-list">
            {files.map((f) => (
              <li key={f.id}>
                <div>
                  <strong>{f.original_name}</strong>
                  <small>
                    {Math.round(Number(f.size_bytes) / 1024)} KB ·{" "}
                    {new Date(f.created_at).toLocaleString()}
                  </small>
                </div>
                <span className="pill">{f.mime_type}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No files uploaded for this user.</p>
        )}
      </section>
    </>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        required
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function Error({ text }) {
  return text ? <p className="error">{text}</p> : null;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/users" element={<Protected><Users /></Protected>} />
      <Route path="/users/new" element={<Protected admin><AddUser /></Protected>} />
      <Route path="/users/:id/files" element={<Protected><UserFiles /></Protected>} />
      <Route
        path="*"
        element={
          <Navigate
            to={getToken() ? "/dashboard" : "/login"}
            replace
          />
        }
      />
    </Routes>
  );
}
