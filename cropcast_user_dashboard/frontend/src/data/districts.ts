export interface DistrictData {
  id: string;
  name: string;
  state: string;
  majorCrop: string;
  defaultNDVI: number;
  defaultEVI: number;
  defaultNDMI: number;
  defaultNDRE: number;
  defaultGNDVI: number;
  rainfall: number; // mm
  tempMean: number; // °C
  tempMax: number; // °C
  radiation: number;
  gdd: number;
  waterBalance: number;
  heavyRainDays: number;
  soilNitrogen: number;
  soilPH: number;
  soilOrganicCarbon: number;
  historicalBaselineYield: number; // kg/ha
  history: { year: number; yield: number; yield_tha: number }[];
}

export const DISTRICTS: DistrictData[] = [
  {
    id: 'chandauli',
    name: 'Chandauli',
    state: 'Uttar Pradesh (Rice Bowl of UP)',
    majorCrop: 'Rice / Paddy (Sarna & Hybrid 6444)',
    defaultNDVI: 0.324709,
    defaultEVI: 0.404038,
    defaultNDMI: 0.08,
    defaultNDRE: 0.216789,
    defaultGNDVI: 0.30,
    rainfall: 1107.0,
    tempMean: 29.72,
    tempMax: 45.8,
    radiation: 2750.82,
    gdd: 3013.1,
    waterBalance: 413.37,
    heavyRainDays: 17,
    soilNitrogen: 0.333385,
    soilPH: 3.462317,
    soilOrganicCarbon: 3.17203,
    historicalBaselineYield: 3434.0,
    history: [
      { year: 2020, yield: 3264.0, yield_tha: 3.26 },
      { year: 2021, yield: 3360.0, yield_tha: 3.36 },
      { year: 2022, yield: 3321.0, yield_tha: 3.32 },
      { year: 2023, yield: 3570.0, yield_tha: 3.57 },
      { year: 2024, yield: 3434.0, yield_tha: 3.43 },
    ],
  },
  {
    id: 'azamgarh',
    name: 'Azamgarh',
    state: 'Uttar Pradesh (Purvanchal)',
    majorCrop: 'Rice / Paddy (BPT-5204 / Samba)',
    defaultNDVI: 0.31,
    defaultEVI: 0.38,
    defaultNDMI: 0.08,
    defaultNDRE: 0.21,
    defaultGNDVI: 0.29,
    rainfall: 971.6,
    tempMean: 29.34,
    tempMax: 45.0,
    radiation: 2722.36,
    gdd: 2956.5,
    waterBalance: 303.2,
    heavyRainDays: 17,
    soilNitrogen: 0.416427,
    soilPH: 4.384517,
    soilOrganicCarbon: 3.311528,
    historicalBaselineYield: 2434.0,
    history: [
      { year: 2020, yield: 2413.0, yield_tha: 2.41 },
      { year: 2021, yield: 2390.0, yield_tha: 2.39 },
      { year: 2022, yield: 2448.0, yield_tha: 2.45 },
      { year: 2023, yield: 2323.0, yield_tha: 2.32 },
      { year: 2024, yield: 2434.0, yield_tha: 2.43 },
    ],
  },
  {
    id: 'gorakhpur',
    name: 'Gorakhpur',
    state: 'Uttar Pradesh (Eastern Terai Margin)',
    majorCrop: 'Rice / Paddy (MTU-7029 / Swarna)',
    defaultNDVI: 0.32,
    defaultEVI: 0.39,
    defaultNDMI: 0.09,
    defaultNDRE: 0.22,
    defaultGNDVI: 0.30,
    rainfall: 1133.2,
    tempMean: 29.18,
    tempMax: 43.5,
    radiation: 2769.96,
    gdd: 2933.0,
    waterBalance: 444.69,
    heavyRainDays: 16,
    soilNitrogen: 0.448166,
    soilPH: 3.834081,
    soilOrganicCarbon: 3.255536,
    historicalBaselineYield: 2877.0,
    history: [
      { year: 2020, yield: 2409.0, yield_tha: 2.41 },
      { year: 2021, yield: 2232.0, yield_tha: 2.23 },
      { year: 2022, yield: 2389.0, yield_tha: 2.39 },
      { year: 2023, yield: 2869.0, yield_tha: 2.87 },
      { year: 2024, yield: 2877.0, yield_tha: 2.88 },
    ],
  },
  {
    id: 'pilibhit',
    name: 'Pilibhit',
    state: 'Uttar Pradesh (Terai Region)',
    majorCrop: 'Rice / Paddy (PR-126 & Basmati)',
    defaultNDVI: 0.33,
    defaultEVI: 0.41,
    defaultNDMI: 0.09,
    defaultNDRE: 0.22,
    defaultGNDVI: 0.31,
    rainfall: 1122.9,
    tempMean: 28.58,
    tempMax: 44.8,
    radiation: 2726.65,
    gdd: 2841.8,
    waterBalance: 432.89,
    heavyRainDays: 15,
    soilNitrogen: 0.461026,
    soilPH: 3.58872,
    soilOrganicCarbon: 3.011867,
    historicalBaselineYield: 3209.0,
    history: [
      { year: 2020, yield: 3641.0, yield_tha: 3.64 },
      { year: 2021, yield: 3373.0, yield_tha: 3.37 },
      { year: 2022, yield: 3232.0, yield_tha: 3.23 },
      { year: 2023, yield: 2431.0, yield_tha: 2.43 },
      { year: 2024, yield: 3209.0, yield_tha: 3.21 },
    ],
  },
];
