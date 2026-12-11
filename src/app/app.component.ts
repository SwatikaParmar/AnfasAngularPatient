import { Component } from '@angular/core';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { LanguageSwitcherServiceService } from './shared/services/language-switcher.service.service';
import { MessagingService } from './shared/services/messaging-service';
import { LoadingService } from './shared/services/loading.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.css'],
    standalone: false
})
export class AppComponent {
  title = 'Anfas';
  currentLanguage: string = 'en';
  isOffline: boolean = false;
  message: any;
  constructor(
    private translateService: TranslateService,
    private languageService: LanguageSwitcherServiceService,
    private router: Router,
    public loadingService: LoadingService,
      private messagingService: MessagingService,
  ) {
    this.translateService.setFallbackLang(this.currentLanguage);
    this.languageService.language$.subscribe(lang => {
      this.currentLanguage = lang;
      this.translateService.use(lang);
      document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    });
  }
  ngOnInit() {
    this.router.events.subscribe((defaultpage) => {
      if (defaultpage instanceof NavigationStart) {
        // tslint:disable-next-line: max-line-length
        if (defaultpage.url === '/login') {
          localStorage.removeItem('currentUser');
        }
      }
    });

     this.messagingService.requestPermission(); // This stores token in localStorage
  this.messagingService.receiveMessaging();
  this.message = this.messagingService.currentMessage;
  this.isOffline = !navigator.onLine;

  }

  changeLanguage(lang: string) {
    this.languageService.setLanguage(lang);
  }
  }



