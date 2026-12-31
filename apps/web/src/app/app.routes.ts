import type { Routes } from '@angular/router';
import { LoginPage } from './session/login.page';
import { RegisterPage } from './session/register.page';
import { connectedOnly } from './session/connected-only.guard';
import { PeoplePage } from './people/people.page';
import { ConversationPage } from './wall/conversation.page';
import { WallPage } from './wall/wall.page';

export const routes: Routes = [
  { path: 'mur', title: 'Mon mur – Crafty', component: WallPage, canActivate: [connectedOnly] },
  {
    path: 'conversation/:id',
    title: 'Conversation – Crafty',
    component: ConversationPage,
    canActivate: [connectedOnly],
  },
  {
    path: 'trouver',
    title: "Trouver quelqu'un – Crafty",
    component: PeoplePage,
    canActivate: [connectedOnly],
  },
  { path: 'connexion', title: 'Se connecter – Crafty', component: LoginPage },
  { path: 'inscription', title: "S'inscrire – Crafty", component: RegisterPage },
  { path: '**', redirectTo: 'mur' },
];
