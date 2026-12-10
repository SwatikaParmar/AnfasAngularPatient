import { Location } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { ContentService } from 'src/app/shared/services/content.service';
import { environment } from 'src/environments/environment';
import {
  getMedicalReportTypeId,
  getMedicalReportTypeName,
  getMedicalReportTypeOptions,
  resolveRequestType,
} from '../request-types';

@Component({
    selector: 'app-request-detail',
    templateUrl: './request-detail.component.html',
    styleUrls: ['./request-detail.component.css'],
    standalone: false
})
export class RequestDetailComponent {
  detail: any;
  rootUrl = environment.rootPathUrl;
  private readonly destroyRef = inject(DestroyRef);
  private medicalReportTypeOption: any;

  constructor(
    private contentService: ContentService,
    private spinner: NgxSpinnerService,
    private route: ActivatedRoute,
    private location: Location,
    private translate: TranslateService
  ) {}

  get requestType() {
    const id = Number(this.detail?.requestTypeId ?? this.detail?.requestTypeID);
    return resolveRequestType(this.detail, id);
  }

  get medicalReportTypeName(): string {
    const isArabic = this.translate.currentLang()?.startsWith('ar') ?? false;
    const arabicName =
      this.detail?.medicalReportTypeNameAr?.trim() ||
      this.detail?.medicalReportTypeNameArabic?.trim();
    const catalogName = this.medicalReportTypeOption
      ? getMedicalReportTypeName(this.medicalReportTypeOption, isArabic, '').trim()
      : '';

    return (
      (isArabic && arabicName) ||
      this.detail?.medicalReportTypeName?.trim() ||
      catalogName ||
      arabicName ||
      ''
    );
  }

  get description(): string | undefined {
    return this.detail?.discretion?.trim() || this.detail?.description?.trim();
  }

  get declarationAccepted(): boolean | undefined {
    const accepted =
      this.detail?.isDeclarationAccepted ??
      this.detail?.declarationAcceptance ??
      this.detail?.declarationAccepted;
    return typeof accepted === 'boolean' ? accepted : undefined;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.params['id']);
    if (id > 0) {
      this.Detail(id);
    } else {
      this.spinner.hide();
    }
  }

  Detail(id: number): void {
    const mrn = localStorage.getItem('mrn') || '';
    this.spinner.show();

    this.contentService.requestDetail(id, mrn).pipe(
      switchMap(response => {
        this.detail = response?.status || response?.isSuccess ? response.data : undefined;
        this.medicalReportTypeOption = undefined;
        const typeId = this.detail?.medicalReportTypeId ?? this.detail?.medicalReportTypeID;

        if (this.requestType !== 'medicalreport' || typeId == null || typeId === '' || this.medicalReportTypeName) {
          return of(undefined);
        }

        return this.contentService.getMedicalReportTypes().pipe(
          map(catalog => getMedicalReportTypeOptions(catalog)?.find(
            option => String(getMedicalReportTypeId(option)) === String(typeId)
          )),
          catchError(() => of(undefined))
        );
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.spinner.hide())
    ).subscribe({
      next: option => this.medicalReportTypeOption = option,
      error: () => this.detail = undefined,
    });
  }

  getStatusColor(status: any): string {
    switch (status) {
      case 1:
        return 'orange';  // Yellow or Orange
      case 2:
        return 'green';
      case 3:
        return 'red';
      default:
        return 'black';  // Default color
    }
  }

  backClicked(): void {
    this.location.back();
  }
}


