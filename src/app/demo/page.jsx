import BillingApp from '@/components/BillingApp';

export const revalidate = 3600;

export const metadata = {
  title: 'Live Interactive Demo (No Login Required)',
  description:
    'Try FitLedger gym billing software instantly with no login required — test PT 50/50 splits, 1-day passes, inquiries, WhatsApp bills & Excel reports.',
  robots: {
    index: false,
    follow: true
  }
};

export default function DemoPage() {
  return <BillingApp demoMode />;
}
