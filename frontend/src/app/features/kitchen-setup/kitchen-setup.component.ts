import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { KitchenOption, KitchenStation } from '../../core/models/recipe.model';
import { RecipeService } from '../../core/services/recipe.service';
import { formatCategory } from '../../core/utils/recipe-format';
import {
  ChecklistItem,
  cleaningCards,
  dailyChecklist,
  fillingPrep,
  InfoCard,
  monthlyChecklist,
  miscCards,
  pantryCards,
  saucePrep,
  storageCards,
  weeklyChecklist,
} from './kitchen-setup.data';

type SectionId =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'fillings'
  | 'filling-prep'
  | 'sauces'
  | 'sauce-prep'
  | 'assembly'
  | 'pantry'
  | 'cleaning'
  | 'storage'
  | 'misc';

@Component({
  selector: 'app-kitchen-setup',
  templateUrl: './kitchen-setup.component.html',
  styleUrl: './kitchen-setup.component.scss',
})
export class KitchenSetupComponent implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formatCategory = formatCategory;
  protected readonly dailyChecklist = dailyChecklist;
  protected readonly weeklyChecklist = weeklyChecklist;
  protected readonly monthlyChecklist = monthlyChecklist;
  protected readonly fillingPrep = fillingPrep;
  protected readonly saucePrep = saucePrep;
  protected readonly pantryCards = pantryCards;
  protected readonly cleaningCards = cleaningCards;
  protected readonly storageCards = storageCards;
  protected readonly miscCards = miscCards;

  protected readonly openSection = signal<SectionId>('daily');
  protected readonly checked = signal<Set<string>>(new Set());
  protected readonly stations = signal<KitchenStation[]>([]);
  protected readonly submitMessage = signal('');
  protected readonly submitError = signal('');
  protected readonly submitting = signal(false);

  ngOnInit(): void {
    this.recipeService
      .kitchenMethods()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.stations.set(res.stations),
        error: () => this.stations.set([]),
      });
  }

  toggleSection(id: SectionId): void {
    this.openSection.set(id);
    this.submitMessage.set('');
    this.submitError.set('');
  }

  isOpen(id: SectionId): boolean {
    return this.openSection() === id;
  }

  toggleCheck(id: string): void {
    this.checked.update((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  isChecked(id: string): boolean {
    return this.checked().has(id);
  }

  isChecklistSection(id: SectionId): boolean {
    return id === 'daily' || id === 'weekly' || id === 'monthly';
  }

  submitChecklist(): void {
    const sectionId = this.openSection();
    if (!this.isChecklistSection(sectionId)) {
      return;
    }

    const items = this.checklistFor(sectionId).map((item) => ({
      id: item.id,
      label: item.label,
      detail: item.detail ?? '',
      checked: this.isChecked(item.id),
    }));

    this.submitMessage.set('');
    this.submitError.set('');
    this.submitting.set(true);
    this.recipeService.submitChecklist({ sectionId, items }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.submitMessage.set(res.message);
        this.checked.update((current) => {
          const next = new Set(current);
          for (const item of items) {
            next.delete(item.id);
          }
          return next;
        });
      },
      error: (err) => {
        this.submitting.set(false);
        this.submitError.set(err.error?.message || 'Unable to submit this checklist.');
      },
    });
  }

  fillingStations(): KitchenStation[] {
    return this.stations().filter((station) => station.fillings.length);
  }

  sauceStations(): KitchenStation[] {
    return this.stations().filter((station) => station.sauces.length);
  }

  assemblyStations(): KitchenStation[] {
    return this.stations().filter((station) => station.assembly?.length);
  }

  makingLines(option: KitchenOption): string[] {
    if (option.making?.length) {
      return option.making;
    }
    if (option.details?.length && !option.ingredients?.length) {
      return option.details;
    }
    return option.details ?? [];
  }

  cards(): { id: SectionId; title: string }[] {
    return [
      { id: 'daily', title: 'Daily checklist' },
      { id: 'weekly', title: 'Weekly checklist' },
      { id: 'monthly', title: 'Monthly checklist' },
      { id: 'fillings', title: 'Fillings' },
      { id: 'filling-prep', title: 'Filling preparation' },
      { id: 'sauces', title: 'Sauces' },
      { id: 'sauce-prep', title: 'Sauce preparation' },
      { id: 'assembly', title: 'Assembly workflow' },
      { id: 'pantry', title: 'Pantry' },
      { id: 'cleaning', title: 'Cleaning tips' },
      { id: 'storage', title: 'Storage' },
      { id: 'misc', title: 'Miscellaneous' },
    ];
  }

  checklistFor(id: SectionId): ChecklistItem[] {
    if (id === 'daily') {
      return this.dailyChecklist;
    }
    if (id === 'weekly') {
      return this.weeklyChecklist;
    }
    return this.monthlyChecklist;
  }

  infoFor(id: SectionId): InfoCard[] {
    const map: Partial<Record<SectionId, InfoCard[]>> = {
      'filling-prep': this.fillingPrep,
      'sauce-prep': this.saucePrep,
      pantry: this.pantryCards,
      cleaning: this.cleaningCards,
      storage: this.storageCards,
      misc: this.miscCards,
    };
    return map[id] ?? [];
  }
}
