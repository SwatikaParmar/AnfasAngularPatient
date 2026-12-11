import { AsyncPipe, DatePipe } from '@angular/common';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { provideTranslateService, TranslatePipe } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireAuthModule } from '@angular/fire/compat/auth';
import { AngularFireMessagingModule } from '@angular/fire/compat/messaging';
import { NgxSpinnerModule } from 'ngx-spinner';
import { ToastrModule } from 'ngx-toastr';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { MaintenanceComponent } from './maintenance/maintenance.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { JwtInterceptor } from './shared/helpers/jwt.interceptor';
import { LoadingInterceptor } from './shared/helpers/loading.interceptor';
import { MessagingService } from './shared/services/messaging-service';

@NgModule({
  declarations: [AppComponent, MaintenanceComponent, PrivacyPolicyComponent],
  imports: [
    BrowserModule,
    AsyncPipe,
    AppRoutingModule,
    BrowserAnimationsModule,
    NgxSpinnerModule,
    TranslatePipe,
    ToastrModule.forRoot({
      timeOut: 4000,
      positionClass: 'toast-bottom-right',
      preventDuplicates: true,
    }),
    AngularFireAuthModule,
    AngularFireModule.initializeApp({
      apiKey: 'AIzaSyDAv0cpNLxGNzD1viqjAsWe0ktoidMuego',
      authDomain: 'anfas-7a927.firebaseapp.com',
      databaseURL: 'https://anfas-7a927-default-rtdb.firebaseio.com',
      projectId: 'anfas-7a927',
      storageBucket: 'anfas-7a927.firebasestorage.app',
      messagingSenderId: '1078172885688',
      appId: '1:1078172885688:web:bd0848b228c9357bee8a4d',
      measurementId: 'G-B3D35H5S50',
    }),
    AngularFireMessagingModule,
  ],
  providers: [
    MessagingService,
    AsyncPipe,
    DatePipe,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: LoadingInterceptor,
      multi: true,
    },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: JwtInterceptor,
      multi: true,
    },
    provideHttpClient(withInterceptorsFromDi()),
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: './assets/i18n/',
        suffix: '.json',
        failOnError: true,
      }),
      fallbackLang: 'en',
    }),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
