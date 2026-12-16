import { Component, computed, effect, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Dictionary, DictionaryItem } from '../../core/models/domain.models';
import { DictionariesAdminFacade } from '../../core/store/admin.facade';
import { ViewStateComponent } from '../shared/view-state.component';

@Component({
  selector: 'app-dictionaries-admin-page',
  imports: [MatIconModule, RouterLink, RouterLinkActive, ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Справочники пусты"
    emptyText="Создайте первый справочник."
    errorText="Не удалось загрузить справочники."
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
        <aside class="dict-list">
          @for (dictionary of dictionaries(); track dictionary.id) {
            <button
              type="button"
              class="dict-item"
              [class.active]="dictionary.id === selectedId()"
              (click)="selectDictionary(dictionary.id)"
            >
              <b>{{ dictionary.name }}</b>
              <span>{{ dictionary.code }} · значений: {{ dictionary.items.length }}</span>
            </button>
          }
          <button type="button" class="ui-btn ui-btn-secondary new-dict" (click)="newDictionary()">
            <mat-icon>add</mat-icon>Новый справочник
          </button>
        </aside>

        @if (draft(); as current) {
          <form class="editor" (submit)="save($event)">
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
                [disabled]="!isNew()"
                (input)="updateDraft({ code: inputValue($event) })"
              />
            </div>

            <h2>Значения</h2>
            @for (item of current.items; track item.id; let i = $index) {
              <div class="item-editor">
                <label>
                  Название *
                  <input
                    class="ui-field"
                    [value]="item.label"
                    (input)="updateItem(i, { label: inputValue($event) })"
                  />
                </label>
                <label>
                  Код *
                  <input
                    class="ui-field"
                    [value]="item.code"
                    (input)="updateItem(i, { code: inputValue($event) })"
                  />
                </label>
                <label class="checkbox-field">
                  <input
                    type="checkbox"
                    [checked]="item.active"
                    (change)="updateItem(i, { active: checkboxValue($event) })"
                  />
                  Активно
                </label>
                <button
                  type="button"
                  class="ui-btn ui-btn-danger"
                  [disabled]="isItemUsed(item)"
                  [title]="isItemUsed(item) ? 'Значение используется и не может быть удалено' : ''"
                  (click)="removeItem(i)"
                >
                  Удалить
                </button>
                @if (isItemUsed(item)) {
                  <span class="used-hint">Используется — удаление запрещено</span>
                }
              </div>
            }
            @if (current.items.length === 0) {
              <p class="hint">Значений пока нет.</p>
            }
            <button type="button" class="ui-btn ui-btn-secondary add-item" (click)="addItem()">
              <mat-icon>add</mat-icon>Добавить значение
            </button>

            @if (formError()) {
              <p class="ui-error">{{ formError() }}</p>
            }
            @if (message()) {
              <p class="success">{{ message() }}</p>
            }
            <footer class="editor-actions">
              @if (!isNew()) {
                @if (confirmingDelete()) {
                  <span class="confirm-text">Удалить справочник целиком?</span>
                  <button type="button" class="ui-btn" (click)="confirmingDelete.set(false)">
                    Нет
                  </button>
                  <button
                    type="button"
                    class="ui-btn ui-btn-danger"
                    [disabled]="saving()"
                    (click)="removeDictionary()"
                  >
                    Да, удалить
                  </button>
                } @else {
                  <button
                    type="button"
                    class="ui-btn ui-btn-danger"
                    (click)="confirmingDelete.set(true)"
                  >
                    Удалить справочник
                  </button>
                }
              }
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="saving()">
                {{ saving() ? 'Сохранение…' : 'Сохранить справочник' }}
              </button>
            </footer>
          </form>
        } @else {
          <p class="hint">Выберите справочник слева или создайте новый.</p>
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
    .dict-list {
      display: grid;
      gap: 8px;
    }
    .dict-item {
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
    .dict-item b {
      color: var(--itsm-color-text-strong);
      font-size: var(--itsm-text-md);
    }
    .dict-item.active {
      border-color: var(--itsm-color-primary);
      background: var(--itsm-color-primary-soft);
    }
    .new-dict {
      justify-self: start;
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
    .form-row {
      display: grid;
      grid-template-columns: 160px 1fr;
      align-items: center;
      gap: 10px;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .item-editor {
      display: grid;
      grid-template-columns: 1fr 1fr auto auto;
      align-items: end;
      gap: 10px;
      padding: 12px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
    }
    .item-editor label {
      display: grid;
      gap: 5px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .checkbox-field {
      display: inline-flex !important;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .used-hint {
      color: var(--itsm-color-danger);
      font-size: var(--itsm-text-sm);
    }
    .ui-btn-danger {
      color: var(--itsm-color-danger);
    }
    .ui-btn-danger:hover {
      background: var(--itsm-color-danger-soft);
    }
    .add-item {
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
    .confirm-text {
      color: var(--itsm-color-danger);
      font-size: var(--itsm-text-sm);
      font-weight: 500;
    }
    .editor-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      justify-content: space-between;
    }
    @media (max-width: 860px) {
      .admin-grid {
        grid-template-columns: 1fr;
      }
      .item-editor {
        grid-template-columns: 1fr 1fr;
      }
    }
    @media (max-width: 620px) {
      .form-row,
      .item-editor {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class DictionariesAdminPageComponent {
  protected readonly facade = inject(DictionariesAdminFacade);
  protected readonly status = this.facade.status;
  private readonly data = this.facade.data;

  protected readonly selectedId = signal('');
  protected readonly draft = signal<Dictionary | null>(null);
  protected readonly isNew = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly confirmingDelete = signal(false);

  protected readonly dictionaries = computed(() => this.data()?.dictionaries ?? []);

  private readonly draftFor = signal<string | null>(null);

  constructor() {
    this.facade.load();
    effect(() => {
      const dictionaries = this.dictionaries();
      if (!this.selectedId() && !this.isNew() && dictionaries[0]) {
        this.selectDictionary(dictionaries[0].id);
      }
    });
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected checkboxValue(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected selectDictionary(id: string): void {
    this.selectedId.set(id);
    this.isNew.set(false);
    const dictionary = this.dictionaries().find((item) => item.id === id);
    if (dictionary && this.draftFor() !== id) {
      this.draftFor.set(id);
      this.draft.set({
        ...dictionary,
        items: dictionary.items.map((item) => ({ ...item })),
      });
      this.formError.set(null);
      this.message.set(null);
      this.confirmingDelete.set(false);
    }
  }

  protected newDictionary(): void {
    this.selectedId.set('');
    this.isNew.set(true);
    this.draftFor.set(null);
    this.draft.set({ id: '', code: '', name: 'Новый справочник', items: [] });
    this.formError.set(null);
    this.message.set(null);
    this.confirmingDelete.set(false);
  }

  protected updateDraft(patch: Partial<Dictionary>): void {
    const draft = this.draft();
    if (draft) {
      this.draft.set({ ...draft, ...patch });
    }
  }

  protected updateItem(index: number, patch: Partial<DictionaryItem>): void {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    this.draft.set({
      ...draft,
      items: draft.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    });
  }

  protected addItem(): void {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    const item: DictionaryItem = {
      id: `item-${Date.now().toString(36)}-${draft.items.length + 1}`,
      code: '',
      label: 'Новое значение',
      active: true,
    };
    this.draft.set({ ...draft, items: [...draft.items, item] });
  }

  protected isItemUsed(item: DictionaryItem): boolean {
    const data = this.data();
    const dictionary = this.draft();
    if (!data || !dictionary || this.isNew()) {
      return false;
    }
    if (dictionary.code === 'warehouses') {
      return data.assets.some((asset) => asset.warehouseId === item.id);
    }
    if (dictionary.code === 'locations') {
      return data.assets.some((asset) => asset.locationId === item.id);
    }
    if (dictionary.code === 'departments') {
      return (
        data.assets.some((asset) => asset.departmentId === item.id) ||
        data.users.some((user) => user.departmentId === item.id)
      );
    }
    return (
      data.assets.some((asset) =>
        Object.values(asset.attributes).some((value) => String(value) === item.label),
      ) ||
      data.requests.some((request) =>
        Object.values(request.fieldValues ?? {}).some(
          (value) => String(value) === item.label || String(value) === item.id,
        ),
      )
    );
  }

  protected removeItem(index: number): void {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    const item = draft.items[index];
    if (item && this.isItemUsed(item)) {
      this.formError.set(`Значение «${item.label}» уже используется и не может быть удалено.`);
      return;
    }
    this.draft.set({
      ...draft,
      items: draft.items.filter((_, i) => i !== index),
    });
    this.formError.set(null);
  }

  protected save(event: Event): void {
    event.preventDefault();
    const draft = this.draft();
    if (!draft || this.saving()) {
      return;
    }
    const name = draft.name.trim();
    const code = draft.code.trim();
    if (!name || !code) {
      this.formError.set('Название и код справочника обязательны.');
      return;
    }
    if (
      this.dictionaries().some(
        (dictionary) => dictionary.code === code && dictionary.id !== draft.id,
      )
    ) {
      this.formError.set(`Код «${code}» уже используется другим справочником.`);
      return;
    }
    if (draft.items.some((item) => !item.label.trim() || !item.code.trim())) {
      this.formError.set('У каждого значения нужны название и код.');
      return;
    }
    const labels = draft.items.map((item) => item.label.trim());
    const codes = draft.items.map((item) => item.code.trim());
    if (new Set(labels).size !== labels.length || new Set(codes).size !== codes.length) {
      this.formError.set('Названия и коды значений должны быть уникальными внутри справочника.');
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    const toSave: Dictionary = {
      ...draft,
      id: draft.id || `dict-${code}`,
      name,
      code,
      items: draft.items.map((item) => ({
        ...item,
        label: item.label.trim(),
        code: item.code.trim(),
      })),
    };
    this.facade.upsert(toSave).subscribe({
      next: () => {
        this.saving.set(false);
        this.isNew.set(false);
        this.selectedId.set(toSave.id);
        this.draftFor.set(toSave.id);
        this.message.set('Справочник сохранён.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(err instanceof Error ? err.message : 'Не удалось сохранить справочник');
      },
    });
  }

  protected removeDictionary(): void {
    const draft = this.draft();
    if (!draft || this.isNew() || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.facade.deleteDictionary(draft.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.selectedId.set('');
        this.draft.set(null);
        this.draftFor.set(null);
        this.confirmingDelete.set(false);
        this.message.set('Справочник удалён.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.confirmingDelete.set(false);
        this.formError.set(err instanceof Error ? err.message : 'Не удалось удалить справочник');
      },
    });
  }
}
