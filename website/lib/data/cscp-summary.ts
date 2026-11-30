/**
 * Aggregates computed from the public CSCP "Chemicals in Cosmetics" CSV
 * (cscpopendata.csv, data.chhs.ca.gov). Product counts are distinct CDPHId values.
 * These are reporting counts only — they make no safety or exposure claims.
 */

export type NamedCount = { name: string; count: number }

export type DashboardSummary = {
  generatedFrom: string
  reportingWindow: { start: string; end: string }
  totals: {
    records: number
    products: number
    companies: number
    brands: number
    chemicals: number
    primaryCategories: number
    discontinuedProducts: number
    chemicalRemovedRecords: number
    avgChemicalsPerProduct: number
  }
  topChemicals: NamedCount[]
  categories: NamedCount[]
  topCompanies: NamedCount[]
  productsByInitialReportYear: { year: string; count: number }[]
  chemicalsPerProduct: NamedCount[]
}

export const cscpSummary: DashboardSummary = {
  generatedFrom: 'cscpopendata.csv (CSCP open data export)',
  reportingWindow: { start: '2009-06-17', end: '2020-06-24' },
  totals: {
    records: 114635,
    products: 36972,
    companies: 635,
    brands: 2396,
    chemicals: 123,
    primaryCategories: 13,
    discontinuedProducts: 4569,
    chemicalRemovedRecords: 2985,
    avgChemicalsPerProduct: 1.11,
  },
  topChemicals: [
    { name: 'Titanium dioxide', count: 32010 },
    { name: 'Silica, crystalline (respirable)', count: 1358 },
    { name: 'Cocamide diethanolamine', count: 898 },
    { name: 'Retinol / retinyl esters (high dose)', count: 726 },
    { name: 'Carbon black', count: 718 },
    { name: 'Mica', count: 678 },
    { name: 'Talc', count: 586 },
    { name: 'Retinyl palmitate', count: 519 },
  ],
  categories: [
    { name: 'Makeup (non-permanent)', count: 18096 },
    { name: 'Nail Products', count: 6920 },
    { name: 'Skin Care', count: 5184 },
    { name: 'Bath Products', count: 2425 },
    { name: 'Sun-Related', count: 1768 },
    { name: 'Hair Care (non-coloring)', count: 1249 },
    { name: 'Hair Coloring', count: 804 },
    { name: 'Fragrances', count: 439 },
  ],
  topCompanies: [
    { name: 'American International Industries', count: 1964 },
    { name: 'Nail Alliance', count: 1583 },
    { name: 'Revlon Consumer Product Corporation', count: 1458 },
    { name: 'AMOREPACIFIC US Inc.', count: 1084 },
    { name: "L'Oreal USA", count: 1052 },
    { name: 'Buth-na-Bodhaige, Inc.', count: 1045 },
  ],
  productsByInitialReportYear: [
    { year: '2009', count: 8848 },
    { year: '2010', count: 5039 },
    { year: '2011', count: 1410 },
    { year: '2012', count: 1584 },
    { year: '2013', count: 2274 },
    { year: '2014', count: 2634 },
    { year: '2015', count: 2507 },
    { year: '2016', count: 1955 },
    { year: '2017', count: 3001 },
    { year: '2018', count: 2429 },
    { year: '2019', count: 4567 },
    { year: '2020', count: 735 },
  ],
  chemicalsPerProduct: [
    { name: '0', count: 584 },
    { name: '1', count: 32369 },
    { name: '2', count: 3592 },
    { name: '3', count: 323 },
    { name: '4', count: 83 },
    { name: '5+', count: 21 },
  ],
}
