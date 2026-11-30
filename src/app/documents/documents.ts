import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DxTemplateDirective } from 'devextreme-angular/core';
import { DxButtonComponent } from 'devextreme-angular/ui/button';
import { DxPopupComponent } from 'devextreme-angular/ui/popup';

import { DocumentRecord, DocumentService } from './document.service';
import { errorMessage } from '../core/api.service';
import { Skeleton } from '../shared/skeleton';
import { PageBadge } from '../shared/page-badge';
import { EmptyState } from '../shared/empty-state';
import { RecordRevisionsService } from '../core/record-revisions.service';

@Component({
  selector: 'app-documents',
  imports: [Skeleton, PageBadge, EmptyState, FormsModule, DxTemplateDirective, DxButtonComponent, DxPopupComponent],
  templateUrl: './documents.html',
  styleUrls: ['./documents.css', '../shared/styles/farm-theme.css'],
})
export class Documents implements OnInit {
  private readonly service = inject(DocumentService);
  readonly records = signal<DocumentRecord[]>([]);
  readonly busy = signal(false);
  readonly message = signal('');
  readonly page = signal(1);
  readonly lastPage = signal(1);
  readonly editing = signal<DocumentRecord | null>(null);
  readonly deleting = signal<DocumentRecord | null>(null);
  title = '';
  file: File | null = null;

  constructor() {
    const revisions = inject(RecordRevisionsService);
    let seen: string | null = null;
    effect(() => {
      const revision = revisions.documents();
      if (this.busy() || revision === null || revision === seen) return;
      seen = revision;
      untracked(() => void this.load(this.page(), true));
    });
  }

  ngOnInit(): void {
    void this.load();
  }

  private listRequest = 0;

  async load(page = this.page(), background = false): Promise<void> {
    const request = ++this.listRequest;
    if (!background) {
      this.busy.set(true);
      this.message.set('');
    }
    try {
      const response = await this.service.list(page);
      if (request !== this.listRequest) return;
      if (page > response.last_page && response.last_page > 0) {
        await this.load(response.last_page, background);
        return;
      }
      this.records.set(response.data);
      this.page.set(response.current_page);
      this.lastPage.set(response.last_page);
    } catch (error) {
      if (!background && request === this.listRequest) this.message.set(errorMessage(error));
    } finally {
      if (!background && request === this.listRequest) this.busy.set(false);
    }
  }

  chooseFile(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  edit(record: DocumentRecord): void {
    this.editing.set(record);
    this.title = record.title;
    this.file = null;
    this.message.set('');
  }

  cancel(input: HTMLInputElement): void {
    this.editing.set(null);
    this.title = '';
    this.file = null;
    input.value = '';
  }

  async save(input: HTMLInputElement): Promise<void> {
    if (this.busy() || !this.title.trim() || (!this.editing() && !this.file)) return;
    if (this.file && this.file.size > 10 * 1024 * 1024) {
      this.message.set('Choose a file smaller than 10 MB.');
      return;
    }
    this.busy.set(true);
    this.message.set('');
    try {
      await this.service.save(
        this.title.trim(),
        this.file,
        this.editing()?.id ?? null,
      );
      this.cancel(input);
      await this.load(1);
    } catch (error) {
      this.message.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  confirmDelete(record: DocumentRecord): void {
    if (this.busy()) return;
    this.message.set('');
    this.deleting.set(record);
  }

  async remove(): Promise<void> {
    const record = this.deleting();
    if (!record || this.busy()) return;
    this.busy.set(true);
    try {
      await this.service.delete(record.id);
      this.deleting.set(null);
      if (this.editing()?.id === record.id) {
        this.editing.set(null);
        this.title = '';
        this.file = null;
      }
      await this.load(1);
    } catch (error) {
      this.message.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
