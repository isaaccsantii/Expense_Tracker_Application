import { Link, NavLink, useSearchParams } from "react-router-dom";

export default function NavBar({ user, onSignOut }) {
  // Carry the selected month from page to page (Dashboard → Summary keeps showing October)
  const [params] = useSearchParams();
  const month = params.get("month");
  const withMonth = (path) => (month ? `${path}?month=${month}` : path);
  const linkClass = ({ isActive }) => `nav-pill${isActive ? " active" : ""}`;

  return (
    <nav className="navbar site-nav" aria-label="Main">
      <div className="container flex-wrap gap-2">
        <Link className="navbar-brand fw-bold d-flex align-items-center gap-2 me-3" to="/">
          <span className="brand-mark" aria-hidden="true">$</span> Pocket Ledger
        </Link>
        {user && (
          <div className="nav-links order-3 order-md-2 flex-grow-1">
            <NavLink to={withMonth("/")} end className={linkClass}>Dashboard</NavLink>
            <NavLink to={withMonth("/summary")} className={linkClass}>Summary</NavLink>
            <NavLink to={withMonth("/budgets")} className={linkClass}>Budgets</NavLink>
            <NavLink to="/categories" className={linkClass}>Categories</NavLink>
          </div>
        )}
        {user ? (
          <div className="d-flex align-items-center gap-2 order-2 order-md-3 ms-auto">
            <span className="small text-white-50 d-none d-sm-inline">
              Hi, <strong className="text-white">{user.full_name.split(" ")[0]}</strong>
            </span>
            <button className="btn btn-sm btn-light" onClick={onSignOut}>Sign out</button>
          </div>
        ) : (
          <div className="d-flex gap-2">
            <NavLink to="/signin" className="btn btn-sm btn-outline-light">Sign in</NavLink>
            <NavLink to="/signup" className="btn btn-sm btn-light">Sign up</NavLink>
          </div>
        )}
      </div>
    </nav>
  );
}
