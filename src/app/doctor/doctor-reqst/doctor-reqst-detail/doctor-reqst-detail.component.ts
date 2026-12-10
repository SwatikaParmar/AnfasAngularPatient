import { Location } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import {
  getMedicalReportTypeId,
  getMedicalReportTypeName,
  getMedicalReportTypeOptions,
  resolveRequestType,
} from 'src/app/Medication/request-types';
import { ContentService } from 'src/app/shared/services/content.service';
import { environment } from 'src/environments/environment';

@Component({
    selector: 'app-doctor-reqst-detail',
    templateUrl: './doctor-reqst-detail.component.html',
    styleUrls: ['./doctor-reqst-detail.component.css'],
    standalone: false
})
export class DoctorReqstDetailComponent {
  detail: any;
  patientList: any[] = [];
  rootUrl = environment.rootPathUrl;
  id: string | null = null;
  page = 1;
  totalItems = 0;
  private readonly destroyRef = inject(DestroyRef);
  private medicalReportTypeOption: any;

  constructor(
    private contentService: ContentService,
    private toastrService: ToastrService,
    private spinner: NgxSpinnerService,
    private route: ActivatedRoute,
    private _location: Location,
    private router: Router,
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
    this.id = this.route.snapshot.params['id'];
    const numericId = Number(this.id);

    if (numericId > 0) {
      this.Detail(numericId);
    } else {
      this.spinner.hide();
    }
  }

  Detail(id: number): void {
    const careProviderCode = localStorage.getItem('loginId') || '';
    this.spinner.show();

    this.contentService.requestDetails(id, careProviderCode).pipe(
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
    this._location.back();
  }

  onPageChange(event: number): void {
    this.page = event;
  }
}


