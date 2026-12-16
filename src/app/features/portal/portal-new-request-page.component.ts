import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CRITICALITY_LABELS, Criticality } from '../../core/models/domain.models';
import { RequestsFacade, RequestTypesFacade } from '../../core/store/requests.facade';
import { AssetsFacade } from '../../core/store/assets.facade';
import { AuthService } from '../../core/auth/auth.service';
import { ViewStateComponent } from '../shared/view-state.component';
import {
  DynamicFieldsComponent,
  FieldValues,
  firstMissingRequiredField,
  withFieldDefaults,
} from '../shared/dynamic-fields.component';
import { PendingAttachment } from '../../core/utils/attachments';
import { AttachmentPickerComponent } from './attachment-picker.component';

@Component({
  selector: 'app-portal-new-request-page',
  imports: [ViewStateComponent, DynamicFieldsComponent, AttachmentPickerComponent],
  template: `<section class="ui-card form-card">
    <header class="ui-card-header"><h1>Новая заявка</h1></header>
    <app-view-state
      [status]="status()"
      emptyTitle="Форма недоступна"
      emptyText="Сейчас нельзя создать заявку."
      errorText="Не удалось открыть форму заявки."
      (retryRequested)="typesFacade.reload()"
    >
      <form (submit)="submit($event)">
        <label
          >Тип заявки
          <select class="ui-field" (change)="onType(selectValue($event))">
            @for (type of availableTypes(); track type.id) {
              <option [value]="type.id">{{ type.name }}</option>
            }
          </select></label
        >
        <label
          >Тема<input
            class="ui-field"
            placeholder="Кратко опишите проблему"
            [value]="subject()"
            (input)="subject.set(inputValue($event))"
        /></label>
        <label
          >Описание<textarea
            class="ui-field"
            rows="4"
            placeholder="Что произошло"
            [value]="description()"
            (input)="description.set(inputValue($event))"
          ></textarea>
        </label>
        <label
          >Критичность
          <select class="ui-field" (change)="criticality.set(criticalityValue($event))">
            @for (option of criticalityOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select></label
        >
        <app-dynamic-fields
          [fields]="selectedTypeFields()"
          [dictionaries]="dictionaries()"
          [assets]="assets()"
          [(values)]="fieldValues"
        />
        <app-attachment-picker [disabled]="submitting()" (filesChange)="pendingFiles.set($event)" />
        @if (submitError()) {
          <p class="ui-error">{{ submitError() }}</p>
        }
        <button
          type="submit"
          class="ui-btn ui-btn-primary"
          [disabled]="submitting() || !portalUser()"
        >
          {{ submitting() ? 'Отправка…' : 'Отправить' }}
        </button>
      </form>
    </app-view-state>
  </section>`,
  styles: `
    .form-card {
      max-width: 560px;
    }
    form {
      display: grid;
      gap: 14px;
      padding: 0 18px 20px;
    }
    label {
      display: grid;
      gap: 6px;
      color: var(--itsm-color-text-muted);
      font-size: 12px;
    }
    textarea.ui-field {
      height: auto;
      padding: 10px 11px;
      resize: vertical;
    }
  `,
})
export class PortalNewRequestPageComponent {
  protected readonly typesFacade = inject(RequestTypesFacade);
  private readonly requestsFacade = inject(RequestsFacade);
  private readonly assetsFacade = inject(AssetsFacade);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly status = this.typesFacade.status;
  private readonly types = this.typesFacade.data;
  protected readonly portalUser = this.auth.user;

  protected readonly availableTypes = computed(() =>
    (this.types() ?? []).filter((type) => type.availableInPortal),
  );
  protected readonly criticalityOptions = Object.entries(CRITICALITY_LABELS).map(
    ([value, label]) => ({
      value: value as Criticality,
      label,
    }),
  );
  protected readonly assets = computed(() => this.assetsFacade.data()?.assets ?? []);
  protected readonly dictionaries = computed(() => this.assetsFacade.data()?.dictionaries ?? []);
  protected readonly selectedType = computed(
    () =>
      this.availableTypes().find((type) => type.id === this.typeId()) ?? this.availableTypes()[0],
  );
  protected readonly selectedTypeFields = computed(() => this.selectedType()?.fields ?? []);

  protected readonly subject = signal('');
  protected readonly description = signal('');
  protected readonly criticality = signal<Criticality>('medium');
  protected readonly typeId = signal('');
  protected readonly fieldValues = signal<FieldValues>({});
  protected readonly pendingFiles = signal<PendingAttachment[]>([]);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);

  constructor() {
    this.typesFacade.load();
    this.assetsFacade.load();
  }

  protected onType(value: string): void {
    this.typeId.set(value);
    const fields = this.availableTypes().find((type) => type.id === value)?.fields ?? [];
    this.fieldValues.set(withFieldDefaults(fields, {}));
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected criticalityValue(event: Event): Criticality {
    return this.selectValue(event) as Criticality;
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const userId = this.portalUser()?.id;
    const typeId = this.typeId() || this.availableTypes()[0]?.id;
    if (!userId || !typeId || !this.subject().trim() || !this.description().trim()) {
      this.submitError.set('Заполните тему и описание заявки.');
      return;
    }
    const fields = this.selectedTypeFields();
    const values = withFieldDefaults(fields, this.fieldValues());
    const missing = firstMissingRequiredField(fields, values);
    if (missing) {
      this.submitError.set(`Заполните обязательное поле «${missing.label}».`);
      return;
    }
    const assetValue = values['asset'];
    this.submitting.set(true);
    this.submitError.set(null);
    this.requestsFacade
      .create({
        subject: this.subject().trim(),
        description: this.description().trim(),
        typeId,
        status: 'new',
        criticality: this.criticality(),
        requesterId: userId,
        assigneeId: null,
        assetId: typeof assetValue === 'string' && assetValue ? assetValue : null,
        createdAt: new Date().toISOString(),
        fieldValues: values,
      })
      .subscribe({
        next: (created) => {
          const files = this.pendingFiles();
          if (files.length === 0) {
            this.submitting.set(false);
            void this.router.navigateByUrl('/portal/requests');
            return;
          }
          this.requestsFacade.uploadAttachments(created.id, files, userId).subscribe({
            next: () => {
              this.submitting.set(false);
              void this.router.navigateByUrl('/portal/requests');
            },
            error: (uploadErr: unknown) => {
              this.submitting.set(false);
              this.submitError.set(
                `Заявка ${created.number} создана, но файлы не прикрепились: ${
                  uploadErr instanceof Error ? uploadErr.message : 'неизвестная ошибка'
                }`,
              );
            },
          });
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.submitError.set(err instanceof Error ? err.message : 'Не удалось создать заявку');
        },
      });
  }
}
