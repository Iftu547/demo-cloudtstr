import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface RepoFile {
  name: string;
  type: 'pdf' | 'doc' | 'sheet' | 'image' | 'video' | 'folder';
  size: string;
  owner: string;
  updated: string;
}

@Component({
  selector: 'app-repository',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './repository.component.html',
  styleUrls: ['./repository.component.scss']
})
export class RepositoryComponent {
  readonly files: RepoFile[] = [
    { name: 'Release-4.2 Test Plan',         type: 'doc',    size: '482 KB', owner: 'Aman Verma',  updated: 'Today, 10:24'  },
    { name: 'Regression Coverage Matrix',    type: 'sheet',  size: '1.2 MB', owner: 'Sara Khan',   updated: 'Yesterday'     },
    { name: 'Auth Module Spec',              type: 'pdf',    size: '3.4 MB', owner: 'Diego Cruz',  updated: '2 days ago'    },
    { name: 'Checkout Flow Walkthrough',     type: 'video',  size: '38 MB',  owner: 'Priya Nair',  updated: '4 days ago'    },
    { name: 'UI Screens v3',                 type: 'folder', size: '— ',     owner: 'Rahul Singh', updated: 'Last week'     },
    { name: 'Bug Triage Snapshots',          type: 'image',  size: '12 MB',  owner: 'Sara Khan',   updated: '2 weeks ago'   }
  ];

  readonly stats = [
    { label: 'Documents', value: 142, tone: 'primary' as const },
    { label: 'Storage',   value: '2.6 GB', tone: 'info' as const },
    { label: 'Members',   value: 18,  tone: 'success' as const }
  ];

  iconFor(type: RepoFile['type']): string {
    return type;
  }
}
