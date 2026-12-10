
export const siteConfig = {
  name: 'Beyond the Vanity',
  subtitle: 'Exploring Chemical Reporting Patterns Across Cosmetic Products',
  nav: [
    { href: '/', label: 'Home' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/data-management', label: 'Data Management' },
  ],
  authors: [
    'Izhna Jamiel Q. Agustin',
    'Simone Julia C. Domo',
    'Maxene Andrea P. Guste',
  ],
  // Link to the published BI dashboard deliverable (e.g. Power BI / Tableau). Leave null until available.
  biDashboardUrl: null as string | null,
  dataset: {
    name: 'Chemicals in Cosmetics',
    publisher: 'California Safe Cosmetics Program (CSCP), California Department of Public Health',
    portalUrl: 'https://data.ca.gov/@california-department-of-public-health/chemicals-in-cosmetics/r/630f9115-0286-4dd6-9e4e-04d406555465',
    programUrl: 'https://www.cdph.ca.gov/Programs/CCDPHP/DEODC/OHB/CSCP/Pages/CSCP.aspx',
    reportableListUrl: 'https://www.cdph.ca.gov/Programs/CCDPHP/DEODC/OHB/CSCP/Pages/ReportingGuidance.aspx',
    citation:
      'California Safe Cosmetics Program, California Department of Public Health. Cosmetics-Chemicals-CA-CDPH.csv.',
  },
} as const
