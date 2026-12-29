import 'server-only';
import { join } from 'node:path';
import {
  Document,
  Font,
  Page,
  Path,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  View
} from '@react-pdf/renderer';
import { BRAND_MARK_PATHS, BRAND_NAME, BRAND_TAGLINE } from '@/config/brand';
import type { Settings } from '@/features/settings/schemas/settings';
import { formatDay } from '@/lib/calendar-date';
import { formatMoney } from '@/lib/money';
import type { Invoice } from '../api/types';
import {
  describeAmountDue,
  INVOICE_QUOTE,
  INVOICE_THANKS,
  invoiceHelp
} from '../constants/invoice-copy';
import { formatPeriod } from '../utils/plan-period';

const FONT = 'Plus Jakarta Sans';
const fontFile = (weight: string) =>
  join(process.cwd(), 'src/features/billing/pdf/fonts', `PlusJakartaSans-${weight}.ttf`);

Font.register({
  family: FONT,
  fonts: [
    { src: fontFile('Regular'), fontWeight: 400 },
    { src: fontFile('SemiBold'), fontWeight: 600 }
  ]
});
// Names and addresses must not be split with a hyphen
Font.registerHyphenationCallback((word) => [word]);

const INK = '#18181b';
const SLATE = '#4b5563';
const LINE = '#e5e7eb';
// The app's own cream, and a lighter one for the footer
const CREAM = '#e9e4d8';
const PALE = '#f6f3ec';

const EDGE = 48;
const FOOTER_HEIGHT = 104;

const styles = StyleSheet.create({
  page: {
    paddingTop: EDGE,
    paddingHorizontal: EDGE,
    paddingBottom: FOOTER_HEIGHT + 24,
    fontFamily: FONT,
    fontSize: 10,
    lineHeight: 1.5,
    color: INK
  },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 24 },
  muted: { color: SLATE },
  strong: { fontWeight: 600 },
  right: { textAlign: 'right' },
  // Reaches the edges of the first page only; later pages keep the plain margin
  header: {
    marginTop: -EDGE,
    marginHorizontal: -EDGE,
    paddingVertical: 28,
    paddingHorizontal: EDGE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: INK,
    color: CREAM
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 44, height: 44, borderRadius: 11, backgroundColor: CREAM },
  heading: { fontSize: 20, fontWeight: 600, lineHeight: 1.25 },
  fact: { flexDirection: 'row', gap: 10 },
  factLabel: { width: 38, color: SLATE },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 9, borderBottom: `1 solid ${LINE}` },
  item: { flexGrow: 1, flexBasis: 0 },
  quantity: { width: 56, textAlign: 'right' },
  money: { width: 88, textAlign: 'right' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: FOOTER_HEIGHT,
    paddingHorizontal: EDGE,
    paddingVertical: 20,
    backgroundColor: PALE,
    fontSize: 8.5
  },
  quote: { fontSize: 11, fontWeight: 600, lineHeight: 1.4 }
});

function Mark() {
  return (
    <View style={styles.mark}>
      <Svg viewBox='0 0 512 512' style={{ width: 44, height: 44 }}>
        {BRAND_MARK_PATHS.map((path) => (
          <Path
            key={path}
            d={path}
            fill='none'
            stroke={INK}
            strokeWidth={22}
            strokeLinecap='round'
            strokeLinejoin='round'
          />
        ))}
      </Svg>
    </View>
  );
}

function Header({ number }: Pick<Invoice, 'number'>) {
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <Mark />
        <View>
          <Text style={styles.heading}>{BRAND_NAME}</Text>
          <Text>{BRAND_TAGLINE}</Text>
        </View>
      </View>
      <View>
        <Text style={[styles.heading, styles.right]}>Invoice</Text>
        <Text style={styles.right}>{number}</Text>
      </View>
    </View>
  );
}

function Footer({ number, billingEmail }: { number: string; billingEmail: string }) {
  return (
    <View style={styles.footer} fixed>
      <View style={styles.between}>
        <View style={styles.item}>
          <Text style={styles.quote}>“{INVOICE_QUOTE.lines.join('\n')}”</Text>
          <Text style={styles.muted}>{INVOICE_QUOTE.source}</Text>
        </View>
        <View style={[styles.item, styles.right]}>
          <Text style={styles.strong}>{INVOICE_THANKS}</Text>
          {billingEmail ? (
            <Text style={styles.muted}>
              {invoiceHelp(number)} {billingEmail}
            </Text>
          ) : null}
          <Text
            style={styles.muted}
            render={({ pageNumber, totalPages }) =>
              totalPages > 1 ? `Page ${pageNumber} of ${totalPages}` : ''
            }
          />
        </View>
      </View>
    </View>
  );
}

/** The same invoice as `InvoiceDocument`, laid out for paper. */
function InvoicePdf({ invoice, settings }: { invoice: Invoice; settings: Settings }) {
  const { number, user, currency, lines, total, note, issuedOn, dueOn, period } = invoice;
  const facts = [
    ['Issued', formatDay(issuedOn)],
    ['Due', formatDay(dueOn)],
    ...(period ? [['Period', formatPeriod(period)]] : [])
  ];
  return (
    <Document title={`Invoice ${number}`} author={settings.businessName} language='en'>
      <Page size='A4' style={styles.page}>
        <Header number={number} />

        <View style={[styles.between, { marginTop: 32 }]}>
          <View style={styles.item}>
            <Text style={styles.muted}>From</Text>
            <Text style={styles.strong}>{settings.businessName}</Text>
            {settings.businessAddress && <Text>{settings.businessAddress}</Text>}
            <Text>{settings.billingEmail}</Text>
          </View>
          <View style={styles.item}>
            <Text style={styles.muted}>To</Text>
            <Text style={styles.strong}>{user.name}</Text>
            <Text>{user.email}</Text>
          </View>
          <View style={[styles.item, { flexGrow: 1.5 }]}>
            {facts.map(([label, value]) => (
              <View key={label} style={styles.fact}>
                <Text style={styles.factLabel}>{label}</Text>
                <Text style={styles.item}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ marginTop: 32 }}>
          <View style={[styles.row, styles.muted]} fixed>
            <Text style={styles.item}>Item</Text>
            <Text style={styles.quantity}>Quantity</Text>
            <Text style={styles.money}>Price</Text>
            <Text style={styles.money}>Amount</Text>
          </View>
          {lines.map((line, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- a fixed list without IDs
            <View key={i} style={styles.row} wrap={false}>
              <Text style={styles.item}>{line.description}</Text>
              <Text style={styles.quantity}>{line.quantity}</Text>
              <Text style={styles.money}>{formatMoney(line.unitPrice, currency)}</Text>
              <Text style={styles.money}>
                {formatMoney(line.quantity * line.unitPrice, currency)}
              </Text>
            </View>
          ))}
          <View style={{ paddingTop: 14 }} wrap={false}>
            <View style={[styles.between, styles.strong, { alignItems: 'center' }]}>
              <Text style={{ fontSize: 12 }}>Total</Text>
              <Text style={{ fontSize: 18, lineHeight: 1.3 }}>{formatMoney(total, currency)}</Text>
            </View>
            <Text style={[styles.muted, styles.right]}>{describeAmountDue(invoice)}</Text>
          </View>
        </View>

        {note && <Text style={{ marginTop: 24 }}>{note}</Text>}

        <Footer number={number} billingEmail={settings.billingEmail} />
      </Page>
    </Document>
  );
}

export const renderInvoicePdf = (invoice: Invoice, settings: Settings) =>
  renderToBuffer(<InvoicePdf invoice={invoice} settings={settings} />);
