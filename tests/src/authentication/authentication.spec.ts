import { InvalidCredentialsError } from '@crafty/core/application/authentication/login.usecase.js';
import { createAuthenticationFixture } from './authentication.fixture.js';

const now = new Date('2023-02-14T19:00:00.000Z');
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const password = 'a long enough password';

const createFixture = async () => {
  const fixture = createAuthenticationFixture();
  fixture.givenNowIs(now);
  await fixture.givenUser('Alice', password);
  return fixture;
};

describe('Feature: Logging in', () => {
  test.each(['Alice', 'alice'])('"%s" receives a token that identifies Alice', async (user) => {
    const fixture = await createFixture();

    const token = await fixture.whenUserLogsIn({ user, password });

    await fixture.thenTokenShouldBelongTo(token, 'Alice');
  });

  test('Each login has its own token', async () => {
    const fixture = await createFixture();

    const first = await fixture.whenUserLogsIn({ user: 'Alice', password });
    const second = await fixture.whenUserLogsIn({ user: 'Alice', password });

    expect(first).not.toBe(second);
    await fixture.thenTokenShouldBelongTo(first, 'Alice');
    await fixture.thenTokenShouldBelongTo(second, 'Alice');
  });

  test.each([
    ['a wrong password', 'Alice', 'another good password'],
    ['an unknown user', 'Zorro', password],
    ['a user without a password', 'Bob', password],
  ])('The answer is the same for %s', async (_, user, typedPassword) => {
    const fixture = await createFixture();
    await fixture.givenUser('Bob');

    const token = await fixture.whenUserLogsIn({ user, password: typedPassword });

    expect(token).toBeUndefined();
    fixture.thenErrorShouldBe(InvalidCredentialsError);
    fixture.thenSessionCountShouldBe(0);
  });
});

describe('Feature: Staying logged in', () => {
  test('The token works for 7 days, then stops', async () => {
    const fixture = await createFixture();
    const token = await fixture.whenUserLogsIn({ user: 'Alice', password });

    fixture.givenNowIs(new Date(now.getTime() + 7 * DAY_IN_MS - 1));
    await fixture.thenTokenShouldBelongTo(token, 'Alice');

    fixture.givenNowIs(new Date(now.getTime() + 7 * DAY_IN_MS));
    await fixture.thenTokenShouldBelongTo(token, undefined);
  });

  test('An invented token identifies nobody', async () => {
    const fixture = await createFixture();

    await fixture.thenTokenShouldBelongTo('invented', undefined);
  });

  test('Expired sessions are removed at the next login', async () => {
    const fixture = await createFixture();
    await fixture.whenUserLogsIn({ user: 'Alice', password });
    fixture.givenNowIs(new Date(now.getTime() + 8 * DAY_IN_MS));

    await fixture.whenUserLogsIn({ user: 'Alice', password });

    fixture.thenSessionCountShouldBe(1);
  });
});

describe('Feature: Logging out', () => {
  test('The token stops at once, the other sessions stay', async () => {
    const fixture = await createFixture();
    const phone = await fixture.whenUserLogsIn({ user: 'Alice', password });
    const computer = await fixture.whenUserLogsIn({ user: 'Alice', password });

    await fixture.whenUserLogsOut(phone ?? '');

    await fixture.thenTokenShouldBelongTo(phone, undefined);
    await fixture.thenTokenShouldBelongTo(computer, 'Alice');
  });

  test('A new password closes all the sessions of this user only', async () => {
    const fixture = await createFixture();
    await fixture.givenUser('Bob', password);
    const aliceToken = await fixture.whenUserLogsIn({ user: 'Alice', password });
    const bobToken = await fixture.whenUserLogsIn({ user: 'Bob', password });

    await fixture.whenPasswordIsSet('Alice', 'another good password');

    await fixture.thenTokenShouldBelongTo(aliceToken, undefined);
    await fixture.thenTokenShouldBelongTo(bobToken, 'Bob');
  });

  test('A refused password closes nothing', async () => {
    const fixture = await createFixture();
    const token = await fixture.whenUserLogsIn({ user: 'Alice', password });

    await fixture.whenPasswordIsSet('Alice', 'too short');

    await fixture.thenTokenShouldBelongTo(token, 'Alice');
  });
});
