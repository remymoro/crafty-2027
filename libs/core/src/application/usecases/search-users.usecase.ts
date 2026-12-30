import type { UserRepository } from '../user.repository.js';

export class SearchUsersUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  // Les noms qui commencent par le texte, dans l'ordre alphabétique.
  async handle({ search }: { search: string }): Promise<string[]> {
    // Règle : une recherche vide ne trouve personne.
    if (search.trim().length === 0) {
      return [];
    }

    const users = await this.userRepository.findByNameStart(search);
    return users.map((user) => user.name);
  }
}
