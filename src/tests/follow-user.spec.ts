// Exercice de la leçon 44 : retirer « .skip », puis remplir la fixture et écrire le cas d'usage.
describe('Feature: Following a user', () => {
  test.skip('Alice can follow Bob', async () => {
    const fixture = createFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie', 'Bob'] });
  });
});

type UserFollowees = { user: string; followees: string[] };

const createFixture = () => ({
  givenUserFollowees(_userFollowees: UserFollowees) {
    throw new Error('À écrire');
  },
  async whenUserFollows(_command: { user: string; userToFollow: string }) {
    throw new Error('À écrire');
  },
  async thenUserFolloweesAre(_userFollowees: UserFollowees) {
    throw new Error('À écrire');
  },
});
