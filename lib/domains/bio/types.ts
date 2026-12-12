
export type BioParagraph = {
  id: string
  text: string
  order: number
}

export type Bio = {
  _id?: string
  key: "main"
  paragraphs: BioParagraph[]
  updatedAt: Date
}

export type BioInput = {
  paragraphs: BioParagraph[]
}
