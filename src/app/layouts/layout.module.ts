import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { HeaderComponent } from './header/header.component';
import { LayoutsComponent } from './layouts.component';
import { MenuComponent } from './menu/menu.component';

@NgModule({
  declarations: [HeaderComponent, MenuComponent, LayoutsComponent],
  imports: [CommonModule, RouterModule, TranslatePipe],
})
export class LayoutModule {}
