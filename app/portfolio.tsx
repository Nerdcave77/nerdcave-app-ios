import { Redirect } from 'expo-router';

// WidgetKit taps land here via nerdcave77://portfolio, then continue into
// Market → Portfolio so the existing tab and pane state stay in charge.
export default function PortfolioDeepLink() {
  return <Redirect href="/marketplace?pane=portfolio" />;
}
