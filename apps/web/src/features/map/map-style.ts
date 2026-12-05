import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";

const C = {
  land: "#e4e6ec",
  residential: "#e0e3eb",
  industrial: "#dadde7",
  building: "#b2bfe2",
  park: "#7fcf74",
  wood: "#6cc466",
  grass: "#95d98b",
  sand: "#f4d97a",
  water: "#27b1dd",
  waterDeep: "#1fa3d4",
  shallow: "#8fe3f1",
  minor: "#ffffff",
  primary: "#fff6d6",
  motorway: "#f6cf55",
  rail: "#c3c7d8",
  label: "#262c4a",
  labelHalo: "#f5f6fa",
};

const FONT_REGULAR = ["Noto Sans Regular"];
const FONT_BOLD = ["Noto Sans Bold"];

const NAME: ExpressionSpecification = ["coalesce", ["get", "name:latin"], ["get", "name"]];

const MOTORWAY = ["motorway", "trunk"];
const MID = ["secondary", "tertiary"];
const MINOR = ["minor", "service", "track"];

const roadWidth = (base: number, at18: number): ExpressionSpecification => [
  "interpolate",
  ["exponential", 1.5],
  ["zoom"],
  10,
  base,
  18,
  at18,
];

export const mapStyle: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
  },
  layers: [
    { id: "land", type: "background", paint: { "background-color": C.land } },
    {
      id: "landuse-residential",
      type: "fill",
      source: "omt",
      "source-layer": "landuse",
      filter: ["in", ["get", "class"], ["literal", ["residential", "suburb", "neighbourhood"]]],
      paint: { "fill-color": C.residential },
    },
    {
      id: "landuse-industrial",
      type: "fill",
      source: "omt",
      "source-layer": "landuse",
      filter: ["in", ["get", "class"], ["literal", ["industrial", "commercial", "railway"]]],
      paint: { "fill-color": C.industrial },
    },
    {
      id: "landcover-wood",
      type: "fill",
      source: "omt",
      "source-layer": "landcover",
      filter: ["==", ["get", "class"], "wood"],
      paint: { "fill-color": C.wood },
    },
    {
      id: "landcover-grass",
      type: "fill",
      source: "omt",
      "source-layer": "landcover",
      filter: ["in", ["get", "class"], ["literal", ["grass", "farmland", "wetland"]]],
      paint: { "fill-color": C.grass },
    },
    {
      id: "landcover-sand",
      type: "fill",
      source: "omt",
      "source-layer": "landcover",
      filter: ["==", ["get", "class"], "sand"],
      paint: { "fill-color": C.sand },
    },
    {
      id: "landuse-park",
      type: "fill",
      source: "omt",
      "source-layer": "landuse",
      filter: [
        "in",
        ["get", "class"],
        ["literal", ["park", "cemetery", "pitch", "playground", "garden", "grass"]],
      ],
      paint: { "fill-color": C.park },
    },
    {
      id: "park",
      type: "fill",
      source: "omt",
      "source-layer": "park",
      paint: { "fill-color": C.park, "fill-opacity": 0.8 },
    },
    {
      id: "water",
      type: "fill",
      source: "omt",
      "source-layer": "water",
      paint: {
        "fill-color": [
          "match",
          ["get", "class"],
          "ocean",
          C.waterDeep,
          C.water,
        ] as ExpressionSpecification,
      },
    },
    {
      // A blurred line along each water polygon, pushed inwards, reads as shallow water.
      id: "water-shallow",
      type: "line",
      source: "omt",
      "source-layer": "water",
      // Tiles stop at z14 and carry an 8px buffer that doubles with every overzoomed level;
      // a band wider than that buffer would draw seams along tile edges in open water.
      paint: {
        "line-color": C.shallow,
        "line-width": ["interpolate", ["exponential", 2], ["zoom"], 14, 6, 18, 90],
        "line-offset": ["interpolate", ["exponential", 2], ["zoom"], 14, 3, 18, 45],
        "line-blur": ["interpolate", ["exponential", 2], ["zoom"], 14, 2.5, 18, 36],
        "line-opacity": 0.85,
      },
    },
    {
      id: "waterway",
      type: "line",
      source: "omt",
      "source-layer": "waterway",
      paint: { "line-color": C.water, "line-width": roadWidth(0.8, 4) },
    },
    {
      id: "road-minor",
      type: "line",
      source: "omt",
      "source-layer": "transportation",
      minzoom: 12,
      filter: ["in", ["get", "class"], ["literal", MINOR]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.minor, "line-width": roadWidth(0.5, 9) },
    },
    {
      id: "road-mid",
      type: "line",
      source: "omt",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", MID]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.minor, "line-width": roadWidth(0.9, 12) },
    },
    {
      id: "road-primary",
      type: "line",
      source: "omt",
      "source-layer": "transportation",
      filter: ["==", ["get", "class"], "primary"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.primary, "line-width": roadWidth(1.1, 14) },
    },
    {
      id: "road-motorway",
      type: "line",
      source: "omt",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", MOTORWAY]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": C.motorway, "line-width": roadWidth(1.6, 18) },
    },
    {
      id: "rail",
      type: "line",
      source: "omt",
      "source-layer": "transportation",
      filter: ["in", ["get", "class"], ["literal", ["rail", "transit"]]],
      paint: {
        "line-color": C.rail,
        "line-width": roadWidth(0.6, 2),
      },
    },
    {
      id: "building",
      type: "fill",
      source: "omt",
      "source-layer": "building",
      minzoom: 13,
      paint: {
        "fill-color": C.building,
        "fill-outline-color": C.building,
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 14, 1],
      },
    },
    {
      id: "label-housenumber",
      type: "symbol",
      source: "omt",
      "source-layer": "housenumber",
      minzoom: 14,
      layout: { "text-field": ["get", "housenumber"], "text-font": FONT_REGULAR, "text-size": 10 },
      paint: {
        "text-color": "#5b6386",
        "text-halo-color": C.building,
        "text-halo-width": 1,
        "text-opacity": ["step", ["zoom"], 0, 17, 1],
      },
    },
    {
      id: "label-street",
      type: "symbol",
      source: "omt",
      "source-layer": "transportation_name",
      // Tiles end at z14; with a layer minzoom of 16 this layer came out empty on overzoomed
      // tiles, so both label layers start at 14 and are switched on through paint opacity.
      minzoom: 14,
      layout: {
        "symbol-placement": "line",
        "text-field": NAME,
        "text-font": FONT_REGULAR,
        "text-size": ["interpolate", ["linear"], ["zoom"], 15, 10, 18, 13],
      },
      paint: {
        "text-color": C.label,
        "text-halo-color": C.labelHalo,
        "text-halo-width": 1.2,
        "text-opacity": ["step", ["zoom"], 0, 15, 1],
      },
    },
    {
      id: "label-water",
      type: "symbol",
      source: "omt",
      "source-layer": "water_name",
      layout: { "text-field": NAME, "text-font": FONT_REGULAR, "text-size": 12 },
      paint: { "text-color": "#1c4f86", "text-halo-color": C.labelHalo, "text-halo-width": 1 },
    },
    {
      id: "label-district",
      type: "symbol",
      source: "omt",
      "source-layer": "place",
      filter: [
        "in",
        ["get", "class"],
        ["literal", ["suburb", "quarter", "neighbourhood", "village", "hamlet"]],
      ],
      layout: {
        "text-field": NAME,
        "text-font": FONT_BOLD,
        "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 16, 13],
        "text-max-width": 8,
      },
      paint: { "text-color": C.label, "text-halo-color": C.labelHalo, "text-halo-width": 1.6 },
    },
    {
      id: "label-city",
      type: "symbol",
      source: "omt",
      "source-layer": "place",
      filter: ["in", ["get", "class"], ["literal", ["city", "town"]]],
      layout: {
        "text-field": NAME,
        "text-font": FONT_BOLD,
        "text-size": ["interpolate", ["linear"], ["zoom"], 6, 12, 14, 20],
      },
      paint: { "text-color": C.label, "text-halo-color": C.labelHalo, "text-halo-width": 2 },
    },
  ],
};
