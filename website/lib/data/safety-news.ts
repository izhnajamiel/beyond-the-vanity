export type NewsItem = {
  date: string
  title: string
  jurisdiction: string
  summary: string
  source: { label: string; url: string }
}

export const verifiedNews: NewsItem[] = [
  {
    date: '2025-11-28',
    title: 'FDA withdraws proposed rule on asbestos testing in talc-containing cosmetics',
    jurisdiction: 'United States · FDA',
    summary:
      'The FDA withdrew its proposed rule on testing methods for detecting asbestos in talc-containing cosmetics to further assess technical and scientific concerns raised in public comments. The agency has indicated it intends to propose a new rule, as required under MoCRA.',
    source: { label: 'U.S. Food & Drug Administration', url: 'https://www.fda.gov/cosmetics' },
  },
  {
    date: '2025-01-01',
    title: 'California Toxic-Free Cosmetics Act ingredient restrictions take effect',
    jurisdiction: 'California · AB 2762',
    summary:
      'The Toxic-Free Cosmetics Act, signed in 2020, prohibits the manufacture and sale in California of cosmetic products containing specified intentionally added ingredients, with the restrictions taking effect January 1, 2025.',
    source: {
      label: 'California Legislative Information — AB 2762',
      url: 'https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=201920200AB2762',
    },
  },
  {
    date: '2022-12-29',
    title: 'Modernization of Cosmetics Regulation Act (MoCRA) signed into law',
    jurisdiction: 'United States · FDA',
    summary:
      'MoCRA is the most significant expansion of FDA authority over cosmetics since 1938, introducing facility registration, product listing, adverse event reporting, and safety substantiation requirements.',
    source: {
      label: 'FDA — MoCRA overview',
      url: 'https://www.fda.gov/cosmetics/cosmetics-laws-regulations/modernization-cosmetics-regulation-act-2022-mocra',
    },
  },
  {
    date: '2022-01-01',
    title: 'Fragrance and flavor ingredient reporting begins under SB 312',
    jurisdiction: 'California · CSCP',
    summary:
      'The Cosmetic Fragrance and Flavor Ingredient Right to Know Act of 2020 requires companies to report certain fragrance and flavor ingredients in cosmetics to the California Safe Cosmetics Program.',
    source: {
      label: 'California Safe Cosmetics Program',
      url: 'https://www.cdph.ca.gov/Programs/CCDPHP/DEODC/OHB/CSCP/Pages/CSCP.aspx',
    },
  },
  {
    date: '2011-09-02',
    title: 'Titanium dioxide (airborne, unbound particles of respirable size) added to the Proposition 65 list',
    jurisdiction: 'California · OEHHA',
    summary:
      'The listing covers a specific form of titanium dioxide — airborne, unbound particles of respirable size — which is why it appears as a reportable ingredient. It does not imply that every product containing titanium dioxide poses that exposure.',
    source: {
      label: 'OEHHA — Proposition 65',
      url: 'https://oehha.ca.gov/proposition-65/chemicals/titanium-dioxide-airborne-unbound-particles-respirable-size',
    },
  },
]
