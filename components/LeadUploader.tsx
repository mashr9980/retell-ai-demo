'use client';

import { useRef, useState } from 'react';
import Papa from 'papaparse';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Lead } from '@/lib/types';

interface LeadUploaderProps {
  onLeadsReady: (leads: Lead[]) => void;
}

const REQUIRED_COLUMNS = ['name', 'phone', 'company', 'industry'];

const SAMPLE_CSV = `name,phone,company,industry,email
John Smith,+12125550101,Acme Corp,technology,john@acme.com
Sarah Johnson,+13105550102,Beta LLC,healthcare,sarah@beta.com
Mike Davis,+17025550103,Gamma Inc,finance,mike@gamma.com`;

function downloadSample() {
  const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sample-leads.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function LeadUploader({ onLeadsReady }: LeadUploaderProps) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function parseFile(file: File) {
    setError('');
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete(result) {
        const missing = REQUIRED_COLUMNS.filter(
          (col) => !result.meta.fields?.includes(col),
        );
        if (missing.length) {
          setError(`CSV is missing required columns: ${missing.join(', ')}`);
          return;
        }

        const parsed: Lead[] = result.data.map((row) => ({
          name: row.name?.trim() ?? '',
          phone: row.phone?.trim() ?? '',
          company: row.company?.trim() ?? '',
          industry: row.industry?.trim() ?? '',
          email: row.email?.trim(),
        }));

        const invalid = parsed.filter((l) => !l.name || !l.phone || !l.company);
        if (invalid.length) {
          setError(
            `${invalid.length} row(s) are missing name, phone, or company and will be skipped.`,
          );
        }

        const valid = parsed.filter((l) => l.name && l.phone && l.company);
        if (!valid.length) {
          setError('No valid leads found in the CSV.');
          return;
        }

        setLeads(valid);
        onLeadsReady(valid);
      },
      error(err) {
        setError(`Parse error: ${err.message}`);
      },
    });
  }

  function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const file = files[0];
    if (!file.name.endsWith('.csv')) {
      setError('Only CSV files are supported.');
      return;
    }
    parseFile(file);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Upload Leads</CardTitle>
          <button
            onClick={downloadSample}
            className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
          >
            Download sample CSV
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Drop zone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
            dragging
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-muted/30'
          }`}
        >
          <svg
            className="h-8 w-8 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <p className="text-sm font-medium">Drop CSV file here</p>
          <p className="text-xs text-muted-foreground">
            or click to browse — requires: name, phone, company, industry
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {leads.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">
              {leads.length} lead{leads.length !== 1 ? 's' : ''} ready
            </p>
            <div className="max-h-52 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Industry</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.map((lead, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{lead.name}</TableCell>
                      <TableCell className="font-mono text-xs">{lead.phone}</TableCell>
                      <TableCell>{lead.company}</TableCell>
                      <TableCell>{lead.industry}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
