import { Component, computed, input, model } from '@angular/core';
import { Asset, Dictionary, FormFieldDefinition } from '../../core/models/domain.models';

export type FieldValues = Record<string, string | number | boolean>;

export function defaultFieldValues(fields: FormFieldDefinition[]): FieldValues {
  const values: FieldValues = {};
  for (const field of fields) {
    if (field.defaultValue !== undefined) {
      values[field.key] =
        field.type === 'number' && typeof field.defaultValue === 'string'
          ? Number(field.defaultValue)
          : field.defaultValue;
    } else if (field.type === 'checkbox') {
      values[field.key] = false;
    }
  }
  return values;
}

export function withFieldDefaults(
  fields: FormFieldDefinition[],
  current: FieldValues,
): FieldValues {
  return { ...defaultFieldValues(fields), ...current };
}

/** Первое обязательное поле без значения (для checkbox — не отмечено). */
export function firstMissingRequiredField(
  fields: FormFieldDefinition[],
  values: FieldValues,
): FormFieldDefinition | null {
  return (
    fields.find((field) => {
      if (!field.required) {
        return false;
      }
      const value = values[field.key];
      return value === undefined || value === '' || (field.type === 'checkbox' && value !== true);
    }) ?? null
  );
}

@Component({
  selector: 'app-dynamic-fields',
  template: `
    @for (field of fields(); track field.key) {
      <div class="form-row">
        <label class="field-label" [attr.for]="'dyn-' + field.key">
          {{ field.label }}{{ field.required ? ' *' : '' }}
        </label>
        <div class="field-control">
          @switch (field.type) {
            @case ('textarea') {
              <textarea
                class="ui-field"
                rows="3"
                [id]="'dyn-' + field.key"
                [placeholder]="field.placeholder ?? ''"
                [disabled]="disabled()"
                [value]="textValue(field.key)"
                (input)="setText(field.key, inputValue($event))"
              ></textarea>
            }
            @case ('number') {
              <input
                class="ui-field"
                type="number"
                [id]="'dyn-' + field.key"
                [placeholder]="field.placeholder ?? ''"
                [disabled]="disabled()"
                [value]="textValue(field.key)"
                (input)="setNumber(field.key, inputValue($event))"
              />
            }
            @case ('date') {
              <input
                class="ui-field"
                type="date"
                [id]="'dyn-' + field.key"
                [disabled]="disabled()"
                [value]="textValue(field.key)"
                (change)="setText(field.key, inputValue($event))"
              />
            }
            @case ('checkbox') {
              <label class="checkbox-field">
                <input
                  type="checkbox"
                  [id]="'dyn-' + field.key"
                  [disabled]="disabled()"
                  [checked]="values()[field.key] === true"
                  (change)="setCheckbox(field.key, $event)"
                />
                Да
              </label>
            }
            @case ('dictionary') {
              <select
                class="ui-field"
                [id]="'dyn-' + field.key"
                [disabled]="disabled()"
                (change)="setText(field.key, selectValue($event))"
              >
                <option value="">— Выберите —</option>
                @for (item of itemsFor(field.dictionaryCode); track item.id) {
                  <option [value]="item.label" [selected]="item.label === textValue(field.key)">
                    {{ item.label }}
                  </option>
                }
              </select>
            }
            @case ('asset') {
              <select
                class="ui-field"
                [id]="'dyn-' + field.key"
                [disabled]="disabled()"
                (change)="setText(field.key, selectValue($event))"
              >
                <option value="">— Выберите актив —</option>
                @for (asset of assets(); track asset.id) {
                  <option [value]="asset.id" [selected]="asset.id === textValue(field.key)">
                    {{ asset.inventoryId || 'Без ID' }} · {{ asset.vendor }} {{ asset.model }}
                  </option>
                }
              </select>
            }
            @case ('file') {
              <input
                class="ui-field file-input"
                type="file"
                [id]="'dyn-' + field.key"
                [disabled]="disabled()"
                (change)="setFile(field.key, $event)"
              />
              @if (textValue(field.key)) {
                <span class="hint">{{ textValue(field.key) }}</span>
              }
            }
            @default {
              <input
                class="ui-field"
                type="text"
                [id]="'dyn-' + field.key"
                [placeholder]="field.placeholder ?? ''"
                [disabled]="disabled()"
                [value]="textValue(field.key)"
                (input)="setText(field.key, inputValue($event))"
              />
            }
          }
          @if (field.hint) {
            <span class="hint">{{ field.hint }}</span>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .form-row {
      display: grid;
      grid-template-columns: 180px 1fr;
      align-items: start;
      gap: 10px;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .field-label {
      padding-top: 8px;
    }
    .field-control {
      display: grid;
      gap: 4px;
    }
    textarea.ui-field {
      height: auto;
      padding: 10px 11px;
      resize: vertical;
    }
    .file-input {
      height: auto;
      padding: 7px 11px;
    }
    .checkbox-field {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
    }
    .hint {
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    @media (max-width: 620px) {
      .form-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .field-label {
        padding-top: 0;
      }
    }
  `,
})
export class DynamicFieldsComponent {
  readonly fields = input<FormFieldDefinition[]>([]);
  readonly dictionaries = input<Dictionary[]>([]);
  readonly assets = input<Asset[]>([]);
  readonly disabled = input(false);
  readonly values = model<FieldValues>({});

  protected readonly dictionaryItems = computed(() => {
    const result = new Map<string, Dictionary['items']>();
    for (const dictionary of this.dictionaries()) {
      result.set(
        dictionary.code,
        dictionary.items.filter((item) => item.active),
      );
    }
    return result;
  });

  protected itemsFor(code: string | undefined) {
    return code ? (this.dictionaryItems().get(code) ?? []) : [];
  }

  protected textValue(key: string): string {
    const value = this.values()[key];
    return value === undefined ? '' : String(value);
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  private updateValue(key: string, value: string | number | boolean): void {
    this.values.set({ ...this.values(), [key]: value });
  }

  protected setText(key: string, value: string): void {
    this.updateValue(key, value);
  }

  protected setNumber(key: string, value: string): void {
    this.updateValue(key, value === '' ? '' : Number(value));
  }

  protected setCheckbox(key: string, event: Event): void {
    this.updateValue(key, (event.target as HTMLInputElement).checked);
  }

  protected setFile(key: string, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.updateValue(key, file?.name ?? '');
  }
}
