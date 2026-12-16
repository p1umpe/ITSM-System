import { Component, computed, effect, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FormFieldDefinition, FormFieldType, RequestType } from '../../core/models/domain.models';
import { DictionariesAdminFacade, RequestTypesAdminFacade } from '../../core/store/admin.facade';
import { ViewStateComponent } from '../shared/view-state.component';

const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  text: 'Строка',
  textarea: 'Текст',
  number: 'Число',
  date: 'Дата',
  dictionary: 'Справочник',
  asset: 'Актив',
  file: 'Файл',
  checkbox: 'Флажок',
};

@Component({
  selector: 'app-request-types-admin-page',
  imports: [MatIconModule, RouterLink, RouterLinkActive, ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Типов заявок нет"
    emptyText="Создайте первый тип заявки."
    errorText="Не удалось загрузить типы заявок."
    (retryRequested)="facade.reload()"
  >
    <section class="ui-card admin">
      <header class="ui-card-header admin-header">
        <div>
          <h1>Администрирование</h1>
          <p class="subtitle">Конструктор форм типов заявок и справочники</p>
        </div>
        <nav class="admin-tabs">
          <a routerLink="/administration/request-types" routerLinkActive="active">Типы заявок</a>
          <a routerLink="/administration/dictionaries" routerLinkActive="active">Справочники</a>
        </nav>
      </header>

      <div class="admin-grid">
        <aside class="type-list">
          @for (type of types(); track type.id) {
            <button
              type="button"
              class="type-item"
              [class.active]="type.id === selectedId()"
              (click)="selectType(type.id)"
            >
              <b>{{ type.name }}</b>
              <span>{{ type.code }} · полей: {{ type.fields.length }}</span>
              <span>{{
                type.availableInPortal ? 'Доступна в портале' : 'Только рабочий интерфейс'
              }}</span>
            </button>
          }
        </aside>

        @if (draft(); as current) {
          <form class="editor" (submit)="save($event)">
            <div class="builtin-box">
              <b>Всегда присутствуют:</b> Тема *, Описание *, Критичность * — эти поля нельзя
              отключить в конструкторе.
            </div>
            <div class="form-row">
              Название *
              <input
                class="ui-field"
                [value]="current.name"
                (input)="updateDraft({ name: inputValue($event) })"
              />
            </div>
            <div class="form-row">
              Код *
              <input
                class="ui-field"
                [value]="current.code"
                (input)="updateDraft({ code: inputValue($event) })"
              />
            </div>
            <div class="form-row">
              Описание
              <input
                class="ui-field"
                [value]="current.description ?? ''"
                (input)="updateDraft({ description: inputValue($event) })"
              />
            </div>
            <label class="checkbox-row">
              <input
                type="checkbox"
                [checked]="current.availableInPortal"
                (change)="updateDraft({ availableInPortal: checkboxValue($event) })"
              />
              Доступна в портале самообслуживания
            </label>

            <h2>Настраиваемые поля</h2>
            @for (field of current.fields; track field.key; let i = $index) {
              <div class="field-editor">
                <div class="field-head">
                  <b>{{ field.label || 'Без названия' }}</b>
                  <span class="field-actions">
                    <button
                      type="button"
                      class="ui-btn ui-btn-secondary"
                      [disabled]="i === 0"
                      (click)="moveField(i, -1)"
                    >
                      <mat-icon>arrow_upward</mat-icon>
                    </button>
                    <button
                      type="button"
                      class="ui-btn ui-btn-secondary"
                      [disabled]="i === current.fields.length - 1"
                      (click)="moveField(i, 1)"
                    >
                      <mat-icon>arrow_downward</mat-icon>
                    </button>
                    <button type="button" class="ui-btn ui-btn-danger" (click)="removeField(i)">
                      Удалить
                    </button>
                  </span>
                </div>
                <div class="field-grid">
                  <label>
                    Название *
                    <input
                      class="ui-field"
                      [value]="field.label"
                      (input)="updateField(i, { label: inputValue($event) })"
                    />
                  </label>
                  <label>
                    Ключ
                    <input class="ui-field" [value]="field.key" disabled />
                  </label>
                  <label>
                    Тип
                    <select
                      class="ui-field"
                      (change)="updateField(i, { type: fieldTypeValue($event) })"
                    >
                      @for (option of fieldTypeOptions; track option.value) {
                        <option [value]="option.value" [selected]="option.value === field.type">
                          {{ option.label }}
                        </option>
                      }
                    </select>
                  </label>
                  @if (field.type === 'dictionary') {
                    <label>
                      Справочник
                      <select
                        class="ui-field"
                        (change)="updateField(i, { dictionaryCode: selectValue($event) })"
                      >
                        <option value="">— Выберите —</option>
                        @for (dictionary of dictionaries(); track dictionary.id) {
                          <option
                            [value]="dictionary.code"
                            [selected]="dictionary.code === field.dictionaryCode"
                          >
                            {{ dictionary.name }}
                          </option>
                        }
                      </select>
                    </label>
                  }
                  <label>
                    Подсказка
                    <input
                      class="ui-field"
                      [value]="field.hint ?? ''"
                      (input)="updateField(i, { hint: inputValue($event) })"
                    />
                  </label>
                  <label>
                    Placeholder
                    <input
                      class="ui-field"
                      [value]="field.placeholder ?? ''"
                      (input)="updateField(i, { placeholder: inputValue($event) })"
                    />
                  </label>
                  <label>
                    Значение по умолчанию
                    <input
                      class="ui-field"
                      [value]="defaultText(field)"
                      (input)="
                        updateField(i, { defaultValue: defaultFromText(field, inputValue($event)) })
                      "
                    />
                  </label>
                  <label class="checkbox-field">
                    <input
                      type="checkbox"
                      [checked]="field.required"
                      (change)="updateField(i, { required: checkboxValue($event) })"
                    />
                    Обязательное поле
                  </label>
                </div>
              </div>
            }

            <button type="button" class="ui-btn ui-btn-secondary add-field" (click)="addField()">
              <mat-icon>add</mat-icon>Добавить поле
            </button>

            @if (formError()) {
              <p class="ui-error">{{ formError() }}</p>
            }
            @if (message()) {
              <p class="success">{{ message() }}</p>
            }
            <footer class="editor-actions">
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="saving()">
                {{ saving() ? 'Сохранение…' : 'Сохранить тип' }}
              </button>
            </footer>
          </form>
        } @else {
          <p class="hint">Выберите тип заявки слева.</p>
        }
      </div>
    </section>
  </app-view-state>`,
  styles: `
    .admin {
      padding-bottom: 18px;
    }
    .admin-header {
      align-items: flex-start;
      flex-wrap: wrap;
    }
    .subtitle {
      margin: 6px 0 0;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .admin-tabs {
      display: flex;
      gap: 6px;
    }
    .admin-tabs a {
      padding: 8px 14px;
      border-radius: var(--itsm-radius-sm);
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
      font-weight: 500;
      text-decoration: none;
    }
    .admin-tabs a.active {
      background: var(--itsm-color-primary-soft);
      color: var(--itsm-color-primary);
    }
    .admin-tabs a:focus-visible {
      outline: 2px solid var(--itsm-color-primary);
      outline-offset: 2px;
    }
    .admin-grid {
      display: grid;
      grid-template-columns: 240px 1fr;
      gap: 18px;
      padding: 0 18px;
      align-items: start;
    }
    .type-list {
      display: grid;
      gap: 8px;
    }
    .type-item {
      display: grid;
      gap: 3px;
      padding: 12px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
      background: var(--itsm-color-surface);
      color: var(--itsm-color-text-muted);
      font: inherit;
      font-size: var(--itsm-text-sm);
      text-align: left;
      cursor: pointer;
    }
    .type-item b {
      color: var(--itsm-color-text-strong);
      font-size: var(--itsm-text-md);
    }
    .type-item.active {
      border-color: var(--itsm-color-primary);
      background: var(--itsm-color-primary-soft);
    }
    .editor {
      display: grid;
      gap: 14px;
    }
    .editor h2 {
      margin: 8px 0 0;
      color: var(--itsm-color-heading);
      font-size: var(--itsm-text-lg);
      font-weight: 500;
    }
    .builtin-box {
      padding: 12px 14px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
      background: var(--itsm-color-canvas);
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .form-row {
      display: grid;
      grid-template-columns: 160px 1fr;
      align-items: center;
      gap: 10px;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .checkbox-row,
    .checkbox-field {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .field-editor {
      display: grid;
      gap: 10px;
      padding: 14px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
    }
    .field-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: var(--itsm-color-heading);
    }
    .field-actions {
      display: inline-flex;
      gap: 6px;
    }
    .field-actions mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
    .field-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .field-grid label {
      display: grid;
      gap: 5px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .field-grid .checkbox-field {
      align-self: end;
      min-height: 36px;
      font-size: var(--itsm-text-md);
    }
    .ui-btn-danger {
      color: var(--itsm-color-danger);
    }
    .ui-btn-danger:hover {
      background: var(--itsm-color-danger-soft);
    }
    .add-field {
      justify-self: start;
    }
    .success {
      margin: 0;
      color: var(--itsm-color-success);
      font-size: var(--itsm-text-sm);
    }
    .hint {
      margin: 0;
      color: var(--itsm-color-text-muted);
    }
    .editor-actions {
      display: flex;
      justify-content: flex-end;
    }
    @media (max-width: 860px) {
      .admin-grid {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 620px) {
      .field-grid,
      .form-row {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class RequestTypesAdminPageComponent {
  protected readonly facade = inject(RequestTypesAdminFacade);
  private readonly dictionariesFacade = inject(DictionariesAdminFacade);
  protected readonly status = this.facade.status;
  private readonly data = this.facade.data;
  private readonly dictionariesData = this.dictionariesFacade.data;

  protected readonly selectedId = signal('');
  protected readonly draft = signal<RequestType | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly fieldTypeOptions = Object.entries(FIELD_TYPE_LABELS).map(([value, label]) => ({
    value: value as FormFieldType,
    label,
  }));

  protected readonly types = computed(() => this.data() ?? []);
  protected readonly dictionaries = computed(() => this.dictionariesData()?.dictionaries ?? []);

  private readonly draftFor = signal<string | null>(null);

  constructor() {
    this.facade.load();
    this.dictionariesFacade.load();
    effect(() => {
      const types = this.types();
      if (!this.selectedId() && types[0]) {
        this.selectType(types[0].id);
      }
    });
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected fieldTypeValue(event: Event): FormFieldType {
    return this.selectValue(event) as FormFieldType;
  }

  protected checkboxValue(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected selectType(id: string): void {
    this.selectedId.set(id);
    const type = this.types().find((item) => item.id === id);
    if (type && this.draftFor() !== id) {
      this.draftFor.set(id);
      this.draft.set({
        ...type,
        fields: type.fields.map((field) => ({ ...field })),
      });
      this.formError.set(null);
      this.message.set(null);
    }
  }

  protected updateDraft(patch: Partial<RequestType>): void {
    const draft = this.draft();
    if (draft) {
      this.draft.set({ ...draft, ...patch });
    }
  }

  protected updateField(index: number, patch: Partial<FormFieldDefinition>): void {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    this.draft.set({
      ...draft,
      fields: draft.fields.map((field, i) => (i === index ? { ...field, ...patch } : field)),
    });
  }

  protected removeField(index: number): void {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    this.draft.set({
      ...draft,
      fields: draft.fields.filter((_, i) => i !== index),
    });
  }

  protected moveField(index: number, direction: -1 | 1): void {
    const draft = this.draft();
    const target = index + direction;
    if (!draft || target < 0 || target >= draft.fields.length) {
      return;
    }
    const fields = [...draft.fields];
    const [moved] = fields.splice(index, 1);
    fields.splice(target, 0, moved);
    this.draft.set({ ...draft, fields });
  }

  protected addField(): void {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    let suffix = draft.fields.length + 1;
    let key = `field${suffix}`;
    while (draft.fields.some((field) => field.key === key)) {
      suffix += 1;
      key = `field${suffix}`;
    }
    this.draft.set({
      ...draft,
      fields: [...draft.fields, { key, label: 'Новое поле', type: 'text', required: false }],
    });
  }

  protected defaultText(field: FormFieldDefinition): string {
    return field.defaultValue === undefined ? '' : String(field.defaultValue);
  }

  protected defaultFromText(
    field: FormFieldDefinition,
    value: string,
  ): string | number | boolean | undefined {
    if (value === '') {
      return undefined;
    }
    if (field.type === 'number') {
      const numeric = Number(value);
      return Number.isNaN(numeric) ? value : numeric;
    }
    if (field.type === 'checkbox') {
      return value === 'true';
    }
    return value;
  }

  protected save(event: Event): void {
    event.preventDefault();
    const draft = this.draft();
    if (!draft || this.saving()) {
      return;
    }
    if (!draft.name.trim() || !draft.code.trim()) {
      this.formError.set('Название и код типа обязательны.');
      return;
    }
    const keys = draft.fields.map((field) => field.key);
    if (new Set(keys).size !== keys.length) {
      this.formError.set('Ключи полей должны быть уникальными внутри типа.');
      return;
    }
    if (draft.fields.some((field) => !field.label.trim())) {
      this.formError.set('У каждого поля должно быть название.');
      return;
    }
    if (draft.fields.some((field) => field.type === 'dictionary' && !field.dictionaryCode)) {
      this.formError.set('Для полей типа «Справочник» выберите справочник.');
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    const toSave: RequestType = {
      ...draft,
      name: draft.name.trim(),
      code: draft.code.trim(),
      fields: draft.fields.map((field) => ({ ...field, label: field.label.trim() })),
    };
    this.facade.upsert(toSave).subscribe({
      next: () => {
        this.saving.set(false);
        this.draftFor.set(toSave.id);
        this.message.set('Тип заявки сохранён.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(err instanceof Error ? err.message : 'Не удалось сохранить тип');
      },
    });
  }
}
