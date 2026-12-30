import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { UserNameTakenError } from '@crafty/core/application/authentication/register-user.usecase.js';
import { PasswordTooShortError } from '@crafty/core/domain/authentication/password.js';
import { EmptyUserNameError } from '@crafty/core/domain/users/user.js';
import { createFollowingFixture } from '../following/following.fixture.js';

describe('Feature: Registering a user', () => {
  test('Alice can register', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenUserRegisters({ name: 'Alice' });

    await fixture.thenUserShouldExist('Alice');
  });

  test('The spaces around the name are removed', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenUserRegisters({ name: '  Alice ' });

    await fixture.thenUserShouldExist('Alice');
  });

  test.each(['', '   '])('The name "%s" is refused', async (name) => {
    const fixture = createFollowingFixture();

    await fixture.whenUserRegisters({ name });

    fixture.thenErrorShouldBe(EmptyUserNameError);
  });

  test.each(['Alice', 'alice', ' ALICE '])('"%s" is refused when Alice exists', async (name) => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice');

    await fixture.whenUserRegisters({ name });

    fixture.thenErrorShouldBe(UserNameTakenError);
    await fixture.thenUserShouldExist('Alice');
  });

  test('Only the hash of the password is stored', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenUserRegisters({ name: 'Alice', password: 'a long enough password' });

    fixture.thenPasswordHashShouldBe('Alice', 'hash of a long enough password');
  });

  test('A user can exist without a password', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenUserRegisters({ name: 'Alice' });

    await fixture.thenUserShouldExist('Alice');
    fixture.thenPasswordHashShouldBe('Alice', undefined);
  });

  test('Nobody is registered when the password is too short', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenUserRegisters({ name: 'Alice', password: 'too short' });

    fixture.thenErrorShouldBe(PasswordTooShortError);
    await fixture.thenUserShouldNotExist('Alice');
  });
});

describe('Feature: Setting the password of a user', () => {
  test('The new password replaces the old one', async () => {
    const fixture = createFollowingFixture();
    await fixture.whenUserRegisters({ name: 'Alice', password: 'a long enough password' });

    await fixture.whenPasswordIsSet({ user: 'alice', password: 'another good password' });

    fixture.thenPasswordHashShouldBe('Alice', 'hash of another good password');
  });

  test('The old password stays when the new one is too short', async () => {
    const fixture = createFollowingFixture();
    await fixture.whenUserRegisters({ name: 'Alice', password: 'a long enough password' });

    await fixture.whenPasswordIsSet({ user: 'Alice', password: 'too short' });

    fixture.thenErrorShouldBe(PasswordTooShortError);
    fixture.thenPasswordHashShouldBe('Alice', 'hash of a long enough password');
  });

  test('An unknown user cannot have a password', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenPasswordIsSet({ user: 'Zorro', password: 'a long enough password' });

    fixture.thenErrorShouldBe(UserNotFoundError);
  });
});
