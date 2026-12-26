/* Lottery system definitions. Pure data + helpers, no DOM access. */
"use strict";

const LOTTERIES = {
  lotto: {
    id: "lotto",
    name: "Norsk Lotto",
    shortName: "Lotto",
    country: "Norway",
    region: "Norway",
    mainPick: 7,
    mainMax: 34,
    starPick: 0,
    starMin: 1,
    starMax: 0,
    starLabel: "",
    drawDay: "Saturday",
    accent: "lotto",
    // Typical sum band (~middle 80% of random 7-of-34 rows)
    defaultSumMin: 90,
    defaultSumMax: 155,
    zoneSize: 10,
    drawsPerWeek: 1,
    // Default price per row in NOK; user-editable because prices change.
    defaultRowPrice: 6,
    currency: "NOK",
    /* Data sources, tried in order (see js/crawler.js and
       docs/DATAINNHENTING-HISTORISKE-TALL.md). */
    launch: "1986-04-19",
    // Draws per week over time, used to judge whether a week is complete.
    // drawDays: 0 = Sunday … 6 = Saturday.
    schedule: [{ from: "1986-04-19", perWeek: 1, drawDays: [6] }],
    api: {
      // The results API behind norsk-tipping.no's own results page.
      v2: "https://api.norsk-tipping.no/LotteryGameInfo/v2/api/results/lotto",
      v2WindowDays: 15 * 7 - 1,
      // Endpoint used by 2015-era wrappers; kept as a last resort.
      legacy: "https://www.norsk-tipping.no/api-lotto/getResultInfo.json"
    },
    data: {
      bundled: "data/lotto.csv",
      thirdParty: null,
      csvName: "lotto-results.csv"
    }
  },
  eurojackpot: {
    id: "eurojackpot",
    name: "Eurojackpot",
    shortName: "Eurojackpot",
    country: "Europe",
    region: "Europe",
    mainPick: 5,
    mainMax: 50,
    starPick: 2,
    starMin: 1,
    starMax: 12,
    starLabel: "Star numbers",
    drawDay: "Tuesday & Friday",
    accent: "euro",
    defaultSumMin: 95,
    defaultSumMax: 160,
    zoneSize: 10,
    drawsPerWeek: 2,
    defaultRowPrice: 25,
    currency: "NOK",
    launch: "2012-03-23",
    // Automatic results are restricted to the current 5/50 + 2/12 format.
    // Official rules: norsk-tipping.no/lotteri/eurojackpot/slik-spiller-du.
    // The Friday schedule continued across the format transition; Tuesday
    // draws began on 29 March 2022.
    automaticHistoryFrom: "2022-03-25",
    // One Friday draw until March 2022; Tuesday draws from 29 March 2022.
    schedule: [{ from: "2012-03-23", perWeek: 1, drawDays: [5] }, { from: "2022-03-29", perWeek: 2, drawDays: [2, 5] }],
    api: {
      // The open-source client github.com/X104n/lotto requests Eurojackpot as the game
      // "eurojackpot all"; plain "eurojackpot" is kept as a fallback variant.
      v2: "https://api.norsk-tipping.no/LotteryGameInfo/v2/api/results/eurojackpot%20all",
      v2Alt: ["https://api.norsk-tipping.no/LotteryGameInfo/v2/api/results/eurojackpot"],
      v2WindowDays: 15 * 7 - 1,
      legacy: "https://www.norsk-tipping.no/api-eurojackpot/getResultInfo.json"
    },
    data: {
      bundled: "data/eurojackpot.csv",
      // Independent, openly published dataset used as a fallback and for cross-checks.
      thirdParty: {
        label: "GitHub dataset eonurk/EuroJackpot",
        url: "https://raw.githubusercontent.com/eonurk/EuroJackpot/main/eurojackpot_results.csv"
      },
      csvName: "eurojackpot-results.csv"
    }
  }
};

function catalogLottery(def) {
  const mean = def.mainPick * (def.mainMax + 1) / 2;
  const deviation = Math.sqrt(def.mainPick * (def.mainMax - def.mainPick) * (def.mainMax + 1) / 12);
  return Object.assign({
    shortName: def.name,
    starPick: 0,
    starMin: 1,
    starMax: 0,
    starLabel: "",
    zoneSize: 10,
    drawsPerWeek: def.drawDays.length,
    defaultSumMin: Math.max(def.mainPick, Math.floor(mean - 1.28 * deviation)),
    defaultSumMax: Math.ceil(mean + 1.28 * deviation),
    defaultRowPrice: 1,
    accent: "global",
    api: null,
    data: { bundled: null, thirdParty: null, csvName: `${def.id}-results.csv` },
    schedule: [{ from: def.launch, perWeek: def.drawDays.length, drawDays: def.drawDays }],
    launch: def.launch
  }, def);
}

Object.assign(LOTTERIES, {
  powerball: catalogLottery({
    id: "powerball", name: "Powerball", country: "United States", region: "North America",
    mainPick: 5, mainMax: 69, starPick: 1, starMax: 26, starLabel: "Powerball",
    drawDay: "Monday, Wednesday & Saturday", drawDays: [1, 3, 6], launch: "1992-04-22",
    // The current 5/69 + 1/26 matrix began with the 7 October 2015 draw.
    // Official rules/results: powerball.com and its draw-result pages for
    // 2015-10-07 and 2021-08-23.
    // Current-format draws were Wednesday/Saturday until Mondays began on
    // 23 August 2021.
    automaticHistoryFrom: "2015-10-07",
    schedule: [
      { from: "2015-10-07", perWeek: 2, drawDays: [3, 6] },
      { from: "2021-08-23", perWeek: 3, drawDays: [1, 3, 6] }
    ],
    currency: "USD", currencySymbol: "$", defaultRowPrice: 2, accent: "powerball",
    api: {
      socrata: {
        dataset: "d6yy-54nr",
        availableFrom: "2010-02-03",
        currentFormatFrom: "2015-10-07",
        mainField: "winning_numbers",
        combinedSecondary: true,
        label: "New York Open Data (official lottery results; from 2010)"
      }
    }
  }),
  megamillions: catalogLottery({
    id: "megamillions", name: "Mega Millions", country: "United States", region: "North America",
    mainPick: 5, mainMax: 70, starPick: 1, starMax: 24, starLabel: "Mega Ball",
    drawDay: "Tuesday & Friday", drawDays: [2, 5], launch: "1996-09-06",
    // Automatic results are restricted to the current 5/70 + 1/24 format,
    // whose first drawing was 8 April 2025 (megamillions.com/About.aspx).
    automaticHistoryFrom: "2025-04-08",
    currency: "USD", currencySymbol: "$", defaultRowPrice: 5,
    api: {
      socrata: {
        dataset: "5xaw-6ayf",
        availableFrom: "2002-05-17",
        currentFormatFrom: "2025-04-08",
        mainField: "winning_numbers",
        secondaryField: "mega_ball",
        label: "New York Open Data (official lottery results; from 2002)"
      }
    }
  }),
  lottomax: catalogLottery({
    id: "lottomax", name: "Lotto Max", country: "Canada", region: "North America",
    mainPick: 7, mainMax: 50, drawDay: "Tuesday & Friday", drawDays: [2, 5], launch: "2009-09-25",
    currency: "CAD", currencySymbol: "CA$", defaultRowPrice: 5
  }),
  lotto649: catalogLottery({
    id: "lotto649", name: "Lotto 6/49", country: "Canada", region: "North America",
    mainPick: 6, mainMax: 49, drawDay: "Wednesday & Saturday", drawDays: [3, 6], launch: "1982-06-12",
    currency: "CAD", currencySymbol: "CA$", defaultRowPrice: 3
  }),
  melate: catalogLottery({
    id: "melate", name: "Melate", country: "Mexico", region: "North America",
    mainPick: 6, mainMax: 56, drawDay: "Wednesday, Friday & Sunday", drawDays: [0, 3, 5], launch: "1984-08-21",
    currency: "MXN", currencySymbol: "MX$", defaultRowPrice: 15
  }),
  euromillions: catalogLottery({
    id: "euromillions", name: "EuroMillions", country: "Europe", region: "Europe",
    mainPick: 5, mainMax: 50, starPick: 2, starMax: 12, starLabel: "Lucky Stars",
    drawDay: "Tuesday & Friday", drawDays: [2, 5], launch: "2004-02-13",
    currency: "EUR", currencySymbol: "€", defaultRowPrice: 2.5
  }),
  uklotto: catalogLottery({
    id: "uklotto", name: "UK Lotto", country: "United Kingdom", region: "Europe",
    mainPick: 6, mainMax: 59, drawDay: "Wednesday & Saturday", drawDays: [3, 6], launch: "1994-11-19",
    currency: "GBP", currencySymbol: "£", defaultRowPrice: 2
  }),
  laprimitiva: catalogLottery({
    id: "laprimitiva", name: "La Primitiva", country: "Spain", region: "Europe",
    mainPick: 6, mainMax: 49, drawDay: "Monday, Thursday & Saturday", drawDays: [1, 4, 6], launch: "1985-10-17",
    currency: "EUR", currencySymbol: "€", defaultRowPrice: 1
  }),
  lotto6aus49: catalogLottery({
    id: "lotto6aus49", name: "Lotto 6aus49", country: "Germany", region: "Europe",
    mainPick: 6, mainMax: 49, starPick: 1, starMin: 0, starMax: 9, starLabel: "Superzahl",
    drawDay: "Wednesday & Saturday", drawDays: [3, 6], launch: "1955-10-09",
    currency: "EUR", currencySymbol: "€", defaultRowPrice: 1.2
  }),
  lotofrance: catalogLottery({
    id: "lotofrance", name: "Loto", country: "France", region: "Europe",
    mainPick: 5, mainMax: 49, starPick: 1, starMax: 10, starLabel: "Chance number",
    drawDay: "Monday, Wednesday & Saturday", drawDays: [1, 3, 6], launch: "1976-05-19",
    currency: "EUR", currencySymbol: "€", defaultRowPrice: 2.2
  }),
  superenalotto: catalogLottery({
    id: "superenalotto", name: "SuperEnalotto", country: "Italy", region: "Europe",
    mainPick: 6, mainMax: 90, drawDay: "Tuesday, Thursday, Friday & Saturday", drawDays: [2, 4, 5, 6], launch: "1997-12-03",
    currency: "EUR", currencySymbol: "€", defaultRowPrice: 1
  }),
  doublecolorball: catalogLottery({
    id: "doublecolorball", name: "Double Color Ball", country: "China", region: "Asia",
    mainPick: 6, mainMax: 33, starPick: 1, starMax: 16, starLabel: "Blue ball",
    drawDay: "Tuesday, Thursday & Sunday", drawDays: [0, 2, 4], launch: "2003-02-16",
    currency: "CNY", currencySymbol: "¥", defaultRowPrice: 2
  }),
  superlotto: catalogLottery({
    id: "superlotto", name: "Super Lotto", country: "China", region: "Asia",
    mainPick: 5, mainMax: 35, starPick: 2, starMax: 12, starLabel: "Blue balls",
    drawDay: "Monday, Wednesday & Saturday", drawDays: [1, 3, 6], launch: "2007-05-28",
    currency: "CNY", currencySymbol: "¥", defaultRowPrice: 2
  }),
  loto6japan: catalogLottery({
    id: "loto6japan", name: "Loto 6", country: "Japan", region: "Asia",
    mainPick: 6, mainMax: 43, drawDay: "Monday & Thursday", drawDays: [1, 4], launch: "2000-10-05",
    currency: "JPY", currencySymbol: "¥", defaultRowPrice: 200
  }),
  lotto645korea: catalogLottery({
    id: "lotto645korea", name: "Lotto 6/45", country: "South Korea", region: "Asia",
    mainPick: 6, mainMax: 45, drawDay: "Saturday", drawDays: [6], launch: "2002-12-07",
    currency: "KRW", currencySymbol: "₩", defaultRowPrice: 1000
  }),
  lotto649taiwan: catalogLottery({
    id: "lotto649taiwan", name: "Lotto 6/49", country: "Taiwan", region: "Asia",
    mainPick: 6, mainMax: 49, drawDay: "Tuesday & Friday", drawDays: [2, 5], launch: "2002-01-22",
    currency: "TWD", currencySymbol: "NT$", defaultRowPrice: 50
  }),
  ozlotto: catalogLottery({
    id: "ozlotto", name: "Oz Lotto", country: "Australia", region: "Oceania",
    mainPick: 7, mainMax: 47, drawDay: "Tuesday", drawDays: [2], launch: "1994-02-26",
    currency: "AUD", currencySymbol: "A$", defaultRowPrice: 1.2
  }),
  saturdaylotto: catalogLottery({
    id: "saturdaylotto", name: "Saturday Lotto", country: "Australia", region: "Oceania",
    mainPick: 6, mainMax: 45, drawDay: "Saturday", drawDays: [6], launch: "1979-06-22",
    currency: "AUD", currencySymbol: "A$", defaultRowPrice: 1.1
  }),
  megasena: catalogLottery({
    id: "megasena", name: "Mega-Sena", country: "Brazil", region: "South America",
    mainPick: 6, mainMax: 60, drawDay: "Tuesday, Thursday & Saturday", drawDays: [2, 4, 6], launch: "1996-03-11",
    currency: "BRL", currencySymbol: "R$", defaultRowPrice: 5
  })
});

const DEFAULT_LOTTERY_ID = "powerball";
const LOTTERY_CATALOG_ORDER = [
  "powerball", "megamillions", "lottomax", "lotto649", "melate",
  "euromillions", "eurojackpot", "uklotto", "laprimitiva", "lotto6aus49", "lotofrance", "superenalotto",
  "doublecolorball", "superlotto", "loto6japan", "lotto645korea", "lotto649taiwan",
  "ozlotto", "saturdaylotto", "megasena", "lotto"
];

/** Number of zones for the zone-spread criterion (e.g. 1-10, 11-20, ...). */
function lotteryZoneCount(cfg) {
  return Math.ceil(cfg.mainMax / cfg.zoneSize);
}

function zoneOfNumber(cfg, n) {
  return Math.floor((n - 1) / cfg.zoneSize);
}

function binomial(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** Number of equally likely rows — the jackpot odds are 1 in this. */
function jackpotCombinations(cfg) {
  const starMin = cfg.starMin === undefined ? 1 : cfg.starMin;
  const starPoolSize = cfg.starMax - starMin + 1;
  return binomial(cfg.mainMax, cfg.mainPick) * (cfg.starPick ? binomial(starPoolSize, cfg.starPick) : 1);
}
