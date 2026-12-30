// Fabrique un jeton impossible à deviner.
export interface TokenGenerator {
  generate(): string;
}
