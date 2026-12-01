export const siteConfig = {
  name: 'Beyond the Vanity',
  subtitle: 'Exploring Chemical Reporting Patterns Across Cosmetic Products',
  nav: [
    { href: '/', label: 'Home' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/data-management', label: 'Data Management' },
  ],
  // Replace with the project team's names before publishing.
  authors: ['BI Consulting Project Team'],
  // Link to the published BI dashboard deliverable (e.g. Power BI / Tableau). Leave null until available.
  biDashboardUrl: null as string | null,
  dataset: {
    name: 'Chemicals in Cosmetics',
    publisher: 'California Safe Cosmetics Program (CSCP), California Department of Public Health',
    portalUrl: 'https://data.chhs.ca.gov/dataset/chemicals-in-cosmetics',
    programUrl: 'https://www.cdph.ca.gov/Programs/CCDPHP/DEODC/OHB/CSCP/Pages/CSCP.aspx',
    reportableListUrl: 'https://www.cdph.ca.gov/ReportableIngredient',
    citation:
      'California Safe Cosmetics Program, California Department of Public Health. Cosmetics-Chemicals-CA-CDPH.csv.',
  },
} as const
