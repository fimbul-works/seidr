import {
  $,
  createComponent,
  List,
  type ObservableValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import { mapReactive } from "../utils/reactive.js";
import { createFileField } from "./create-file-field.js";
import type { FileFieldProps, FileFieldRootProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * All-in-One Tier 1 FileField component.
 * Provides an accessible drag-and-drop and file picker interface with automatic
 * validation, file list management, thumbnail previews, and form control integration.
 */
export const FileField = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: FileFieldProps<T> = {} as FileFieldProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      // UseFormControlOptions
      id,
      name,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      // UseFileFieldOptions
      translations,
      multiple,
      accept,
      maxFiles,
      allowDragAndDrop,
      minFileSize,
      maxFileSize,
      validate,
      onFileAccept,
      onFileReject,
      onFileChange,
      // Tier-1 slots & prop bags
      label,
      description,
      errorMessage,
      dropzoneText,
      triggerText = "Browse files",
      showItemList = true,
      rootProps,
      labelProps,
      dropzoneProps,
      hiddenInputProps,
      triggerProps,
      itemListProps,
      descriptionProps,
      errorMessageProps,
      ...rest
    } = props;

    const fileField = createFileField({
      id,
      name,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      translations,
      multiple,
      accept,
      maxFiles,
      allowDragAndDrop,
      minFileSize,
      maxFileSize,
      validate,
      onFileAccept,
      onFileReject,
      onFileChange,
    });

    const content: (SeidrChild | undefined)[] = [];

    if (!isUndef(label)) {
      content.push(fileField.Label(labelProps, label));
    }

    const dropzoneChildren: (SeidrChild | undefined)[] = [];
    if (!isUndef(dropzoneText)) {
      dropzoneChildren.push($("p", {}, dropzoneText));
    }
    dropzoneChildren.push(fileField.Trigger(triggerProps, triggerText));

    const dropzoneRole = dropzoneProps?.role ?? "region";

    content.push(
      fileField.Dropzone({ role: dropzoneRole, ...dropzoneProps }, dropzoneChildren),
      fileField.HiddenInput(hiddenInputProps),
    );

    if (!isUndef(description)) {
      content.push(fileField.Description(descriptionProps, description));
    }

    if (!isUndef(errorMessage)) {
      content.push(fileField.ErrorMessage(errorMessageProps, errorMessage));
    }

    if (showItemList) {
      const fileKeys = new WeakMap<File, number>();
      let nextFileKey = 0;
      const getFileKey = (f: File): number => {
        let key = fileKeys.get(f);
        if (isUndef(key)) {
          key = ++nextFileKey;
          fileKeys.set(f, key);
        }
        return key;
      };

      const renderFileItem = (fileVal: ObservableValue<File>) =>
        fileField.Item({ file: fileVal }, [
          fileField.ItemPreviewImage({ file: fileVal }),
          fileField.ItemName({ file: fileVal }),
          fileField.ItemSize({ file: fileVal }),
          fileField.ItemDeleteTrigger(
            {
              file: fileVal,
              ariaLabel: mapReactive(fileVal, (f) => `Remove ${f.name}`),
            },
            "✕",
          ),
        ]);

      const listItems = List(fileField.files, getFileKey, renderFileItem);
      content.push(fileField.ItemList(itemListProps, [listItems]));
    }

    return fileField.Root({ as, ...rest, ...rootProps } as FileFieldRootProps<T>, content);
  },
  "FileField",
);
