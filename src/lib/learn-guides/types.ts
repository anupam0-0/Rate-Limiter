export interface LearnFlowItem {
  title: string;
  body: string;
}

export interface LearnTable {
  headers: string[];
  rows: string[][];
}

export interface LearnGuide {
  heading: string;
  paragraphs: string[];
  bullets?: { label: string; detail: string }[];
  flowHeading?: string;
  flowIntro?: string;
  flowItems?: LearnFlowItem[];
  tableHeading?: string;
  table?: LearnTable;
  howToRead: { label: string; detail: string }[];
}
