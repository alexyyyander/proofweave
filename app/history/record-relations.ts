export type Impact = "landmark" | "major" | "specialist";

const sequences = [
  ["23", "27", "34", "50", "94", "97"], ["24", "62"], ["25", "44", "76", "77", "85"],
  ["09", "13", "32", "54", "63", "78", "86"], ["54", "57", "64"], ["35", "38", "47", "51"],
  ["18", "19", "53", "55"], ["26", "49"], ["17", "41"], ["29", "58"],
  ["33", "37", "45"], ["48", "87"], ["59", "72", "73"], ["89", "90"],
];
export function relatedNumbers(number: string) {
  return [...new Set(sequences.filter(group => group.includes(number)).flat())].filter(n => n !== number);
}

