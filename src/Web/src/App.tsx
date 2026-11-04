import { Route, Router, type RouteSectionProps } from "@solidjs/router";
import { RequireAuth } from "./auth/RequireAuth";
import { Layout } from "./components/Layout";
import { LoginPage } from "./features/auth/LoginPage";
import { HomePage } from "./features/home/HomePage";
import { MembersPage } from "./features/members/MembersPage";
import { ProfilePage } from "./features/profile/ProfilePage";

function ProtectedLayout(props: RouteSectionProps) {
  return (
    <RequireAuth>
      <Layout {...props} />
    </RequireAuth>
  );
}

function NotFound() {
  return <p class="text-stone-600">Siden findes ikke.</p>;
}

export function App() {
  return (
    <Router>
      <Route path="/login" component={LoginPage} />
      <Route path="/" component={ProtectedLayout}>
        <Route path="/" component={HomePage} />
        <Route path="/members" component={MembersPage} />
        <Route path="/profile" component={ProfilePage} />
        <Route path="*404" component={NotFound} />
      </Route>
    </Router>
  );
}
