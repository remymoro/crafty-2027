import { createFollowingFixture } from '../following/following.fixture.js';

describe('Feature: Searching users', () => {
  test.each(['al', 'AL', ' al '])('"%s" finds the names starting with it, sorted', async (search) => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice', 'Bob', 'albert', 'Chantal');

    await fixture.whenUsersAreSearched(search);

    fixture.thenUsersFoundAre(['albert', 'Alice']);
  });

  test('Nobody is found when no name starts with the text', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice');

    await fixture.whenUsersAreSearched('zo');

    fixture.thenUsersFoundAre([]);
  });

  test.each(['', '   '])('An empty search "%s" finds nobody', async (search) => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice');

    await fixture.whenUsersAreSearched(search);

    fixture.thenUsersFoundAre([]);
  });
});
