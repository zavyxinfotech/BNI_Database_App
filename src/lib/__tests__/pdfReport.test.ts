import { describe, expect, it } from 'vitest';
import { buildReportPdfBytes } from '../pdfReport';

describe('pdfReport generator', () => {
  it('generates a valid %PDF-1.4 document with report title, date, and tables', () => {
    const bytes = buildReportPdfBytes({
      title: 'BNI Tycoon Growth Team Report',
      subtitle: 'Team conversion and member performance',
      generatedAt: '10 Dec 2026, 10:30 AM',
      dateRangeLabel: 'All Time',
      summary: [
        { label: 'Total Prospects', value: '12' },
        { label: 'Inductions vs Goal', value: '3 / 10 (30%)' },
      ],
      statusRows: [
        { label: 'New Lead', count: 5, pct: 42 },
        { label: 'Inducted', count: 3, pct: 25 },
      ],
      memberRows: [
        {
          name: 'SAKTHIVEL M',
          total: 6,
          visited: 2,
          applications: 1,
          inducted: 2,
          overdue: 0,
          conversionRate: 33,
        },
      ],
    });

    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('BNI Tycoon Growth Team Report');
    expect(text).toContain('10 Dec 2026, 10:30 AM');
    expect(text).toContain('SAKTHIVEL M');
    expect(text).toContain('%%EOF');
  });

  it('creates multiple pages when member rows exceed single page height', () => {
    const manyMembers = Array.from({ length: 35 }, (_, i) => ({
      name: `MEMBER ${i + 1}`,
      total: i + 1,
      visited: 1,
      applications: 0,
      inducted: 0,
      overdue: 0,
      conversionRate: 0,
    }));

    const bytes = buildReportPdfBytes({
      title: 'BNI Tycoon Growth Team Report',
      subtitle: 'Pagination check',
      generatedAt: '10 Dec 2026',
      dateRangeLabel: 'All Time',
      summary: [{ label: 'Total Prospects', value: '35' }],
      statusRows: [{ label: 'New Lead', count: 35, pct: 100 }],
      memberRows: manyMembers,
    });

    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('Page 1 of 2');
    expect(text).toContain('Page 2 of 2');
  });
});
