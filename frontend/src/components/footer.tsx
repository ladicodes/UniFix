import { Link } from "@/components/link";
import { Logo } from "./logo";

const LINKS = [
  { title: "Get it fixed", links: [["Find a repairer", "/#repairers"], ["Post a job", "/requests/new"], ["My jobs", "/dashboard"]] },
  { title: "Your money", links: [["Where it sits", "/#how"], ["If it isn’t fixed", "/#what-if"], ["Questions", "/#help"]] },
  { title: "Repairers", links: [["Join UniFix", "/join"], ["See the money first", "/#fixers"]] },
  { title: "Account", links: [["Sign in", "/sign-in"], ["Create an account", "/sign-up"]] },
];

export function Footer() {
  return (
    <footer className="landing foot">
      <div className="wrap">
        <div className="foot-top">
          <div>
            <Link className="l-brand" href="/">
              <Logo className="h-8 text-brand" />
            </Link>
            <p>Repairs around your campus. Your money is held until the job is done.</p>
          </div>
          {LINKS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <small>{title}</small>
              {links.map(([label, href]) => (
                <Link key={label} href={href} className="flex min-h-11 items-center">
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="foot-end">
          <span>Preview build. The people, ratings and prices shown are made up.</span>
        </div>
      </div>
    </footer>
  );
}
