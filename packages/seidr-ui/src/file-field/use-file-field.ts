import { isUndef } from "@fimbul-works/hvat";
import { createRef, createValue, isObservable, type ObservableValue, unwrapValue, useId } from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { combineReactive, deriveId, mapReactive } from "../utils/reactive.js";
import type {
  Accept,
  FileFieldIntlTranslations,
  FileRejection,
  UseFileFieldOptions,
  UseFileFieldResult,
} from "./types.js";
import { DEFAULT_FILE_FIELD_INTL, getFiles, parseAcceptedTypes } from "./util.js";

/**
 * Headless state and coordination hook for FileField.
 */
export function useFileField(options: UseFileFieldOptions = {}): UseFileFieldResult {
  const {
    translations: userTranslations,
    multiple: userMultiple = false,
    accept: userAccept,
    maxFiles: userMaxFiles,
    allowDragAndDrop: userAllowDragAndDrop = true,
    minFileSize: userMinFileSize = 0,
    maxFileSize: userMaxFileSize = Number.POSITIVE_INFINITY,
    validate,
    onFileAccept,
    onFileReject,
    onFileChange,
    ...formControlOptions
  } = options;

  const translations: FileFieldIntlTranslations = {
    ...DEFAULT_FILE_FIELD_INTL,
    ...userTranslations,
  };

  const baseId = formControlOptions.id ?? useId("FileField");
  const formControl = useFormControl({
    ...formControlOptions,
    id: baseId,
    fieldId: formControlOptions.fieldId ?? deriveId(baseId, "input"),
  });

  const multiple = mapReactive<boolean | undefined, boolean>(userMultiple, (m) => Boolean(m));
  const accept = mapReactive<Accept, string | undefined>(userAccept, parseAcceptedTypes);
  const allowDragAndDrop = mapReactive<boolean | undefined, boolean>(userAllowDragAndDrop, (d) => Boolean(d));
  const minFileSize = mapReactive<number | undefined, number>(userMinFileSize, (s) => s ?? 0);
  const maxFileSize = mapReactive<number | undefined, number>(userMaxFileSize, (s) => s ?? Number.POSITIVE_INFINITY);
  const maxFiles = combineReactive<number>([userMaxFiles, multiple], () => {
    const m = unwrapValue(userMaxFiles);
    if (!isUndef(m)) return m;
    return unwrapValue(multiple) ? Number.POSITIVE_INFINITY : 1;
  });

  const isDisabled = formControl.isDisabled;
  const isReadOnly = formControl.isReadOnly;
  const isRequired = formControl.isRequired;

  const acceptedFilesControlled = createControlledValue<File[]>({
    defaultValue: [],
    isBlocked: () => isDisabled() || isReadOnly(),
  });
  const acceptedFiles: ObservableValue<File[]> = isObservable<File[]>(acceptedFilesControlled.value)
    ? acceptedFilesControlled.value
    : createValue<File[]>(acceptedFilesControlled.value, { hydrate: false, readOnly: true });

  const rejectedFilesState = createValue<FileRejection[]>([], { hydrate: false });
  const isDraggingState = createValue(false, { hydrate: false });

  const fileInputRef = createRef<HTMLInputElement>();
  const dropzoneRef = createRef<HTMLElement>();

  useFormResetListener(fileInputRef, () => {
    const hadFiles = acceptedFilesControlled.get().length > 0 || rejectedFilesState().length > 0;
    acceptedFilesControlled.reset([]);
    rejectedFilesState([]);
    if (hadFiles) {
      onFileChange?.({
        acceptedFiles: [],
        rejectedFiles: [],
      });
    }
  });

  const openFilePicker = () => {
    if (isDisabled() || isReadOnly()) {
      return;
    }
    const input = fileInputRef();
    if (input) {
      input.click();
    }
  };

  const processFiles = (newFiles: File[]) => {
    if (isDisabled() || isReadOnly()) {
      return;
    }

    const isMulti = unwrapValue(multiple);
    const max = unwrapValue(maxFiles);
    const minSize = unwrapValue(minFileSize);
    const maxSize = unwrapValue(maxFileSize);
    const acceptTypes = unwrapValue(accept);

    const { acceptedFiles: validBatch, rejectedFiles: initialRejections } = getFiles(
      newFiles,
      acceptTypes,
      isMulti,
      max,
      minSize,
      maxSize,
      validate,
    );

    let newlyAccepted: File[] = [];
    const batchRejections: FileRejection[] = [...initialRejections];

    if (isMulti) {
      const current = acceptedFilesControlled.get();
      const remainingCapacity = Math.max(0, max - current.length);

      if (validBatch.length > remainingCapacity) {
        newlyAccepted = validBatch.slice(0, remainingCapacity);
        const overflow = validBatch.slice(remainingCapacity);
        for (const file of overflow) {
          batchRejections.push({ file, errors: ["TOO_MANY_FILES"] });
        }
      } else {
        newlyAccepted = validBatch;
      }

      acceptedFilesControlled.setValue([...current, ...newlyAccepted]);
      rejectedFilesState(batchRejections);
    } else {
      if (validBatch.length === 1) {
        newlyAccepted = [validBatch[0]];
        acceptedFilesControlled.setValue(newlyAccepted);
        rejectedFilesState(batchRejections);
      } else if (batchRejections.length > 0) {
        rejectedFilesState(batchRejections);
      }
    }

    if (newlyAccepted.length > 0) {
      onFileAccept?.(newlyAccepted);
    }
    if (batchRejections.length > 0) {
      onFileReject?.(batchRejections);
    }

    onFileChange?.({
      acceptedFiles: acceptedFilesControlled.get(),
      rejectedFiles: rejectedFilesState(),
    });
  };

  const removeFile = (file: File) => {
    if (isDisabled() || isReadOnly()) {
      return;
    }

    const nextFiles = acceptedFilesControlled.get().filter((f) => f !== file);
    acceptedFilesControlled.setValue(nextFiles);

    onFileChange?.({
      acceptedFiles: nextFiles,
      rejectedFiles: rejectedFilesState(),
    });
  };

  const clearFiles = () => {
    if (isDisabled() || isReadOnly()) {
      return;
    }

    acceptedFilesControlled.setValue([]);
    rejectedFilesState([]);

    onFileChange?.({
      acceptedFiles: [],
      rejectedFiles: [],
    });
  };

  return {
    files: acceptedFiles,
    rejectedFiles: rejectedFilesState,
    isDragging: isDraggingState,
    inputId: formControl.fieldId,
    fileInputRef,
    dropzoneRef,
    translations,
    multiple,
    accept,
    allowDragAndDrop,
    formControl,
    isDisabled,
    isReadOnly,
    isRequired,
    setIsDragging: (dragging: boolean) => isDraggingState(dragging),
    openFilePicker,
    processFiles,
    removeFile,
    clearFiles,
  };
}
