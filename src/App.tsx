import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import './App.css'
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Box,
  Container,
  Paper,
  Stack,
  Typography,
  Divider,
} from '@mui/material';
import { MaterialReactTable } from 'material-react-table';

const dataset = [
  {
    "serial": "1",
    "vendorName": "Banke Bihari",
    "contactName": "Ajay Aggarwal",
    "contactNumber": "+919879879878",
    "contactEmail": "ajay@bankebihari.com",
    "location": "Delhi",
    "brand": "Haldia",
    "grade": "T9",
    "quantityAvailable": "5000 Kg",
    "rate": "158 per kg",
    "paymentTerms": "7 days",
    "date": "2026-03-31"
  }
];


type Entry = {
  // id: string;
  serial: string;
  vendorName: string;
  contactName: string;
  contactNumber: string;
  contactEmail: string;
  location: string;
  brand: string;
  grade: string;
  quantityAvailable: string;
  rate: string;
  paymentTerms: string;
  date: string;
};

type EntryFormState = Omit<Entry, 'id' | 'serial' | 'date'>;

type FieldConfig = {
  key: keyof EntryFormState;
  label: string;
  type?: 'text' | 'tel' | 'email' | 'number';
};

const fieldConfig: FieldConfig[] = [
  { key: 'vendorName', label: 'Vendor Name', type: 'text' },
  { key: 'contactName', label: 'Contact Name', type: 'text' },
  { key: 'contactNumber', label: 'Contact Phone', type: 'tel' },
  { key: 'contactEmail', label: 'Contact Email', type: 'email' },
  { key: 'location', label: 'Location', type: 'text' },
  { key: 'brand', label: 'Brand', type: 'text' },
  { key: 'grade', label: 'Grade', type: 'text' },
  { key: 'quantityAvailable', label: 'Quantity Available (kg)', type: 'number' },
  { key: 'rate', label: 'Rate (per kg)', type: 'number' },
  { key: 'paymentTerms', label: 'Payment Terms', type: 'text' },
];

const emptyFormState: EntryFormState = fieldConfig.reduce(
  (acc, field) => ({ ...acc, [field.key]: '' }),
  {} as EntryFormState,
);

type FormErrors = Record<keyof EntryFormState, string>;

const getInitialErrors = (): FormErrors =>
  fieldConfig.reduce(
    (acc, field) => ({ ...acc, [field.key]: '' }),
    {} as FormErrors,
  );

const getTodayDate = () => new Date().toISOString().split('T')[0];

const validateField = (key: keyof EntryFormState, value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return 'This field is required.';

  if (key === 'contactNumber' && !/^\d{10}$/.test(trimmed)) {
    return 'Must be a 10-digit number.';
  }

  if (
    (key === 'quantityAvailable' || key === 'rate') &&
    !/^\d+(\.\d+)?$/.test(trimmed)
  ) {
    return 'Numbers only (decimals allowed).';
  }

  if (key === 'contactEmail') {
    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmed)) {
      return 'Provide a valid email address.';
    }
  }

  return '';
};

const validateForm = (
  form: EntryFormState,
): { isValid: boolean; nextErrors: FormErrors } => {
  const nextErrors = fieldConfig.reduce(
    (acc, field) => ({
      ...acc,
      [field.key]: validateField(field.key, form[field.key]),
    }),
    {} as FormErrors,
  );

  return {
    isValid: Object.values(nextErrors).every(error => !error),
    nextErrors,
  };
};

const STORAGE_KEY = 'vendor-price-entries';

const readPersistedData = (): Entry[] => {
  if (typeof window === 'undefined') {
    return dataset;
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored) as Entry[];
    } catch (error) {
      console.warn('Failed to parse persisted entries, falling back to seed data.', error);
    }
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
  return dataset;
};

const persistData = (entries: Entry[]) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
};

function App() {
  const [data, setData] = useState<Entry[]>(() => readPersistedData());
  const [formData, setFormData] = useState<EntryFormState>({ ...emptyFormState });
  const [formErrors, setFormErrors] = useState<FormErrors>(() => getInitialErrors());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReload = () => {
    setData(readPersistedData());
  };

  const columns = useMemo(() => [
    {
      accessorKey: 'serial',
      header: 'ID',
      size: 50,
    },
    {
      accessorKey: 'vendorName',
      header: 'Vendor Name',
    },
    {
      accessorKey: 'contactName',
      header: 'Contact Name',
    },
    {
      accessorKey: 'contactNumber',
      header: 'Phone',
    },
    {
      accessorKey: 'contactEmail',
      header: 'Email',
    },
    {
      accessorKey: 'location',
      header: 'Location',
    },
    {
      accessorKey: 'brand',
      header: 'Brand',
    },
    {
      accessorKey: 'grade',
      header: 'Grade',
    },
    {
      accessorKey: 'quantityAvailable',
      header: 'Quantity (Per Kg)',
    },
    {
      accessorKey: 'rate',
      header: 'Rate (Per Kg)',
    },
    {
      accessorKey: 'paymentTerms',
      header: 'Payment Terms',
    },
    {
      accessorKey: 'date',
      header: 'Date',
    },
  ], []);

  const handleFormFieldChange =
    (key: keyof EntryFormState) =>
      (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const value = event.target.value;
        setFormData(prev => ({ ...prev, [key]: value }));
        setFormErrors(prev => ({ ...prev, [key]: validateField(key, value) }));
      };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setFormData({ ...emptyFormState });
    setFormErrors(getInitialErrors());
  };

  const handleCreateEntry = async () => {
    const { isValid, nextErrors } = validateForm(formData);
    setFormErrors(nextErrors);

    if (!isValid) {
      return;
    }

    const sanitizedFormData = fieldConfig.reduce(
      (acc, field) => ({
        ...acc,
        [field.key]: formData[field.key].trim(),
      }),
      {} as EntryFormState,
    );

    // const nextId =
    //   (data ?? []).reduce((max, entry) => Math.max(max, Number(entry.id) ?? 0), 0) + 1;

    // const nextId = Math.max(0, ...(data ?? []).map(entry => entry.id ?? 0)) + 1;
    const nextId = data.length > 0 ? Number(data[data.length - 1].serial) + 1 : 1;
    // console.log("current data: ", data)
    // console.log("next id: ", nextId)
    const newEntry: Entry = {
      serial: nextId.toString(),
      ...sanitizedFormData,
      date: getTodayDate(),
    };

    try {
      setIsSubmitting(true);
      setData(prev => {
        const updated = prev ? [...prev, newEntry] : [newEntry];
        persistData(updated);
        dataset.push(newEntry);
        return updated;
      });
      handleCloseDialog();
    } catch (error) {
      console.error('Failed to add entry', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box
        sx={{
          background:
            'linear-gradient(135deg, rgba(48, 99, 170, 0.85), rgba(45, 212, 191, 0.9))',
          borderRadius: 3,
          p: 3,
          color: 'common.white',
          mb: 3,
          boxShadow: '0 20px 45px rgba(15, 23, 42, 0.45)',
        }}
      >
        <Typography variant="h4" component="h1" fontWeight={600}>
          Vendor Price Master List
        </Typography>
        <Typography variant="body1" sx={{ opacity: 0.85, mt: 1 }}>
          Track vendor quotations, add new offers, and keep the newest rates front and center.
        </Typography>
        <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => setDialogOpen(true)} size="large">
            Add New Entry
          </Button>
          <Button variant="outlined" color="inherit" size="large" onClick={handleReload}>
            Refresh
          </Button>
        </Stack>
      </Box>

      <Paper
        elevation={10}
        sx={{
          borderRadius: 3,
          p: 3,
          mb: 3,
          backgroundColor: 'rgba(223, 222, 222, 0.89)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Stack direction="row" spacing={4} flexWrap="wrap">
          {[
            {
              label: 'Total Entries',
              value: data?.length ?? 0,
            },
            {
              label: 'Latest Serial',
              value: data && data.length > 0 ? data[data.length - 1].serial : 'None',
            },
            {
              label: 'Last Updated',
              value: data && data.length > 0 ? data[data.length - 1].date : getTodayDate(),
            },
          ].map(stat => (
            <Box key={stat.label}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {stat.label}
              </Typography>
              <Typography variant="h5" fontWeight={600}>
                {stat.value}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Paper>

      <Paper
        elevation={4}
        sx={{
          borderRadius: 3,
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <Box
          sx={{
            px: 3,
            py: 2,
            backgroundColor: '#111A2B',
          }}
        >
          <Typography variant="h6" color="white">
            Market Feed
          </Typography>
        </Box>
        <Divider />
        <Box sx={{ p: 3 }}>
          <MaterialReactTable
            columns={columns}
            data={data}
            enableColumnFilters
            enableColumnOrdering
            enableSorting
            enablePagination
            muiTablePaperProps={{ elevation: 0, sx: { background: 'transparent' } }}
            muiTableContainerProps={{ sx: { borderRadius: 0 } }}
          />
        </Box>
      </Paper>

      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Vendor Entry</DialogTitle>
        <DialogContent dividers>
          {fieldConfig.map(field => (
            <TextField
              key={field.key}
              label={field.label}
              value={formData[field.key]}
              onChange={handleFormFieldChange(field.key)}
              margin="dense"
              fullWidth
              type={field.type ?? 'text'}
              error={Boolean(formErrors[field.key])}
              helperText={formErrors[field.key] || undefined}
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button disabled={isSubmitting} onClick={handleCloseDialog}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleCreateEntry} disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Entry'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default App
