import type { Routes } from '@angular/router';
import { LoginPage } from './session/presentation/login.page';
import { RegisterPage } from './session/presentation/register.page';
import { connectedOnly } from './session/presentation/connected-only.guard';
import { WallPage } from './wall/wall.page';

export const routes: Routes = [
  { path: 'mur', title: 'Mon mur – Crafty', component: WallPage, canActivate: [connectedOnly] },
  { path: 'connexion', title: 'Se connecter – Crafty', component: LoginPage },
  { path: 'inscription', title: "S'inscrire – Crafty", component: RegisterPage },
  { path: '**', redirectTo: 'mur' },
];
