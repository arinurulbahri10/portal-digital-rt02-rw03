type DashboardWelcomeProps = { accountName: string; };

export function DashboardWelcome({ accountName }: DashboardWelcomeProps) {
  return (
    <div className="welcome-row">
      <div>
        <h2>Halo, {accountName} 👋</h2>
        <p>Selamat datang di Portal Digital RT 02 RW 03.</p>
      </div>
    </div>
  );
}
