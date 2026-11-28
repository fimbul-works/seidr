import { $, createComponent, createValue, mount, type SeidrChild, SeidrError, unwrapValue } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { FileFieldItemDeleteTrigger } from "./file-field-item-delete-trigger.js";
import { FileFieldItemName } from "./file-field-item-name.js";
import { FileFieldItemPreview } from "./file-field-item-preview.js";
import { FileFieldItemPreviewImage } from "./file-field-item-preview-image.js";
import { FileFieldItemSize } from "./file-field-item-size.js";
import { createFileField, FileField } from "./index.js";

describeDualMode("FileField", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render default structure, roles, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      FileField({
        id: "test-file-field",
        label: "Upload Document",
        description: "PDF or PNG up to 5MB",
        dropzoneText: "Drag and drop your files here",
        triggerText: "Browse Files",
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("role")).toBe("group");
    expect(rootEl.getAttribute("data-component")).toBe("FileField");

    const label = root.querySelector("[data-part='Label']") as HTMLElement;
    expect(label).not.toBeNull();
    expect(label.textContent).toBe("Upload Document");

    const desc = root.querySelector("[data-part='Description']") as HTMLElement;
    expect(desc).not.toBeNull();
    expect(desc.textContent).toBe("PDF or PNG up to 5MB");

    const dropzone = root.querySelector("[data-part='Dropzone']") as HTMLElement;
    expect(dropzone).not.toBeNull();
    expect(dropzone.getAttribute("role")).toBe("region");
    expect(dropzone.getAttribute("aria-label")).toBe("dropzone");
    expect(dropzone.getAttribute("data-dragging")).toBe("false");

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(trigger).not.toBeNull();
    expect(trigger.textContent).toBe("Browse Files");

    const hiddenInput = root.querySelector("input") as HTMLInputElement;
    expect(hiddenInput).not.toBeNull();
    expect(hiddenInput.type).toBe("file");
    expect(hiddenInput.getAttribute("as")).toBeNull();
    expect(hiddenInput.getAttribute("aria-hidden")).toBe("true");
    expect(String(hiddenInput.getAttribute("tabindex"))).toBe("-1");
    expect(label.getAttribute("for")).toBe(hiddenInput.id);
    expect(label.getAttribute("data-component")).toBe("FileField");
    expect(rootEl.getAttribute("aria-labelledby")).toContain(label.id);
    expect(rootEl.getAttribute("aria-describedby")).toContain(desc.id);
  });

  it("supports fine-grained composition via createFileField (Tier 2)", () => {
    let ffInst!: ReturnType<typeof createFileField>;

    const root = setup(() => {
      ffInst = createFileField({
        id: "custom-file-field",
        multiple: true,
      });

      return ffInst.Root({}, [
        ffInst.Label({}, "Select Images"),
        ffInst.Dropzone({}, [ffInst.Trigger({}, "Choose")]),
        ffInst.HiddenInput(),
        ffInst.Description({}, "Multiple files supported"),
      ]);
    });

    const dropzone = root.querySelector("[data-part='Dropzone']") as HTMLElement;
    expect(dropzone).not.toBeNull();
    expect(dropzone.getAttribute("role")).toBe("button");
    expect(String(dropzone.getAttribute("tabindex"))).toBe("0");
    expect(root.querySelector("[data-part='Trigger']")).not.toBeNull();
    const input = root.querySelector("input") as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.multiple).toBe(true);
    expect(unwrapValue(ffInst.multiple)).toBe(true);
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("processes files selected via hidden file input", () => {
        const acceptSpy = vi.fn();
        const changeSpy = vi.fn();
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({
            onFileAccept: acceptSpy,
            onFileChange: changeSpy,
          });

          return ffInst.Root({}, [
            ffInst.Dropzone({}, [ffInst.Trigger({}, "Upload")]),
            ffInst.HiddenInput(),
            ffInst.ItemList({}, [
              ffInst.Item({ file: new File(["content"], "report.pdf", { type: "application/pdf" }) }, [
                ffInst.ItemName({ file: new File(["content"], "report.pdf", { type: "application/pdf" }) }),
                ffInst.ItemSize({ file: new File(["content"], "report.pdf", { type: "application/pdf" }) }),
              ]),
            ]),
          ]);
        });

        const testFile = new File(["test file data"], "invoice.pdf", {
          type: "application/pdf",
        });

        ffInst.processFiles([testFile]);

        expect(ffInst.files().length).toBe(1);
        expect(ffInst.files()[0].name).toBe("invoice.pdf");
        expect(acceptSpy).toHaveBeenCalledWith([testFile]);
        expect(changeSpy).toHaveBeenCalled();
      });

      it("supports drag and drop interactions on dropzone", () => {
        let ffInst!: ReturnType<typeof createFileField>;

        const root = setup(() => {
          ffInst = createFileField({
            multiple: true,
          });

          return ffInst.Root({}, [ffInst.Dropzone({}, [ffInst.Trigger({}, "Browse")]), ffInst.HiddenInput()]);
        });

        const dropzone = root.querySelector("[data-part='Dropzone']") as HTMLElement;

        const dragOverEvent = new Event("dragover", {
          bubbles: true,
          cancelable: true,
        });
        Object.defineProperty(dragOverEvent, "dataTransfer", {
          value: {
            types: ["Files"],
            dropEffect: "none",
          },
        });

        dropzone.dispatchEvent(dragOverEvent);
        expect(dropzone.getAttribute("data-dragging")).toBe("true");
        expect(ffInst.isDragging()).toBe(true);

        const dragLeaveEvent = new Event("dragleave", {
          bubbles: true,
          cancelable: true,
        });
        dropzone.dispatchEvent(dragLeaveEvent);
        expect(dropzone.getAttribute("data-dragging")).toBe("false");
        expect(ffInst.isDragging()).toBe(false);

        const dropFile = new File(["dropped content"], "sample.png", {
          type: "image/png",
        });
        const dropEvent = new Event("drop", {
          bubbles: true,
          cancelable: true,
        });
        Object.defineProperty(dropEvent, "dataTransfer", {
          value: {
            types: ["Files"],
            files: [dropFile],
          },
        });

        dropzone.dispatchEvent(dropEvent);
        expect(dropzone.getAttribute("data-dragging")).toBe("false");
        expect(ffInst.files().length).toBe(1);
        expect(ffInst.files()[0].name).toBe("sample.png");
      });

      it("enforces file type validation with accept", () => {
        const rejectSpy = vi.fn();
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({
            accept: "image/*",
            onFileReject: rejectSpy,
          });

          return ffInst.Root({}, [ffInst.Dropzone(), ffInst.HiddenInput()]);
        });

        const textFile = new File(["plain text"], "notes.txt", {
          type: "text/plain",
        });

        ffInst.processFiles([textFile]);

        expect(ffInst.files().length).toBe(0);
        expect(ffInst.rejectedFiles().length).toBe(1);
        expect(ffInst.rejectedFiles()[0].errors).toContain("FILE_INVALID_TYPE");
        expect(rejectSpy).toHaveBeenCalled();
      });

      it("enforces file size validation with minFileSize and maxFileSize", () => {
        const rejectSpy = vi.fn();
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({
            maxFileSize: 50,
            minFileSize: 10,
            onFileReject: rejectSpy,
          });

          return ffInst.Root({}, [ffInst.Dropzone(), ffInst.HiddenInput()]);
        });

        const tooSmall = new File(["tiny"], "tiny.txt", { type: "text/plain" }); // 4 bytes
        ffInst.processFiles([tooSmall]);
        expect(ffInst.rejectedFiles()[0].errors).toContain("FILE_TOO_SMALL");

        const largeBytes = new Uint8Array(100);
        const tooLarge = new File([largeBytes], "large.dat", {
          type: "application/octet-stream",
        });
        ffInst.processFiles([tooLarge]);
        expect(ffInst.rejectedFiles()[0].errors).toContain("FILE_TOO_LARGE");
      });

      it("enforces file quantity limits with multiple and maxFiles", () => {
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({
            multiple: false,
            maxFiles: 1,
          });

          return ffInst.Root({}, [ffInst.Dropzone(), ffInst.HiddenInput()]);
        });

        const file1 = new File(["a"], "a.txt", { type: "text/plain" });
        const file2 = new File(["b"], "b.txt", { type: "text/plain" });

        // Passing 2 files when multiple is false
        ffInst.processFiles([file1, file2]);
        expect(ffInst.files().length).toBe(0);
        expect(ffInst.rejectedFiles().length).toBe(2);
        expect(ffInst.rejectedFiles()[0].errors).toContain("TOO_MANY_FILES");
      });

      it("deletes a file via ItemDeleteTrigger", () => {
        let ffInst!: ReturnType<typeof createFileField>;

        const fileA = new File(["content A"], "a.txt", { type: "text/plain" });
        const fileB = new File(["content B"], "b.txt", { type: "text/plain" });

        const root = setup(() => {
          ffInst = createFileField({
            multiple: true,
          });

          return ffInst.Root({}, [
            ffInst.Dropzone(),
            ffInst.HiddenInput(),
            ffInst.ItemList({}, [
              ffInst.Item({ file: fileA }, [
                ffInst.ItemName({ file: fileA }),
                ffInst.ItemDeleteTrigger({ file: fileA }, "Delete A"),
              ]),
            ]),
          ]);
        });

        ffInst.processFiles([fileA, fileB]);
        expect(ffInst.files().length).toBe(2);

        const deleteBtn = root.querySelector("[data-part='ItemDeleteTrigger']") as HTMLButtonElement;
        expect(deleteBtn).not.toBeNull();
        deleteBtn.click();

        expect(ffInst.files().length).toBe(1);
        expect(ffInst.files()[0].name).toBe("b.txt");
      });

      it("creates and revokes image preview object URLs cleanly", () => {
        const createSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-preview-url");
        const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

        const imageFile = new File(["fake-image-bytes"], "picture.png", {
          type: "image/png",
        });

        setup(() =>
          FileField({
            id: "img-test",
          }),
        );

        const subApp = createComponent(() => {
          const ff = createFileField();
          return ff.ItemPreviewImage({ file: imageFile });
        });

        const subTarget = getDocument().createElement("div");
        getDocument().body.appendChild(subTarget);
        const subUnmount = mount(subApp, subTarget);

        expect(createSpy).toHaveBeenCalledWith(imageFile);
        const img = subTarget.querySelector("img") as HTMLImageElement;
        expect(img).not.toBeNull();
        expect(img.src).toContain("blob:mock-preview-url");

        // Unmount should revoke object URL
        subUnmount();
        expect(revokeSpy).toHaveBeenCalledWith("blob:mock-preview-url");
        subTarget.remove();

        createSpy.mockRestore();
        revokeSpy.mockRestore();
      });

      it("respects disabled state", () => {
        let ffInst!: ReturnType<typeof createFileField>;

        const root = setup(() => {
          ffInst = createFileField({
            disabled: true,
          });

          return ffInst.Root({}, [ffInst.Dropzone({}, [ffInst.Trigger({}, "Upload")]), ffInst.HiddenInput()]);
        });

        const dropzone = root.querySelector("[data-part='Dropzone']") as HTMLElement;
        expect(dropzone.getAttribute("aria-disabled")).toBe("true");
        expect(dropzone.getAttribute("tabindex")).toBe("-1");

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(trigger.disabled).toBe(true);

        const input = root.querySelector("input") as HTMLInputElement;
        expect(input.disabled).toBe(true);

        const file = new File(["data"], "test.txt", { type: "text/plain" });
        ffInst.processFiles([file]);
        // Disabled should prevent processing files
        expect(ffInst.files().length).toBe(0);
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          FileField({
            id: "axe-file-field",
            label: "Documents",
            description: "Attach your invoices below",
            dropzoneText: "Drop files or browse",
            triggerText: "Browse Files",
          }),
        );

        const results = await axe(root);
        expect(results).toHaveNoViolations();
      });

      it("forwards name and strips 'as' attribute on HiddenInput", () => {
        const root = setup(() =>
          FileField({
            name: "attachments",
            hiddenInputProps: { as: "input" },
          }),
        );

        const hiddenInput = root.querySelector("input") as HTMLInputElement;
        expect(hiddenInput.name).toBe("attachments");
        expect(hiddenInput.getAttribute("as")).toBeNull();
      });

      it("reports accurate accepted/rejected payloads on maxFiles overflow", () => {
        const onAccept = vi.fn();
        const onReject = vi.fn();
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({
            multiple: true,
            maxFiles: 2,
            onFileAccept: onAccept,
            onFileReject: onReject,
          });
          return ffInst.Root({}, [ffInst.Dropzone(), ffInst.HiddenInput()]);
        });

        const f1 = new File(["1"], "1.txt", { type: "text/plain" });
        const f2 = new File(["2"], "2.txt", { type: "text/plain" });
        const f3 = new File(["3"], "3.txt", { type: "text/plain" });

        ffInst.processFiles([f1]);
        expect(onAccept).toHaveBeenLastCalledWith([f1]);
        expect(onReject).not.toHaveBeenCalled();

        ffInst.processFiles([f2, f3]);
        expect(ffInst.files()).toEqual([f1, f2]);
        expect(onAccept).toHaveBeenLastCalledWith([f2]);
        expect(onReject).toHaveBeenCalledWith([{ file: f3, errors: ["TOO_MANY_FILES"] }]);
      });

      it("reactively updates maxFiles when multiple changes from false to true", () => {
        const multiple = createValue(false);
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({ multiple });
          return ffInst.Root({}, [ffInst.Dropzone(), ffInst.HiddenInput()]);
        });

        const f1 = new File(["1"], "1.txt", { type: "text/plain" });
        const f2 = new File(["2"], "2.txt", { type: "text/plain" });

        ffInst.processFiles([f1, f2]);
        expect(ffInst.files().length).toBe(0);

        multiple(true);
        ffInst.processFiles([f1, f2]);
        expect(ffInst.files().length).toBe(2);
      });

      it("clears files on parent form reset", () => {
        let formEl!: HTMLFormElement;
        let ffInst!: ReturnType<typeof createFileField>;

        setup(() => {
          ffInst = createFileField({ name: "docs", multiple: true });
          formEl = $("form", {}, [ffInst.Root({}, [ffInst.Dropzone(), ffInst.HiddenInput()])]);
          return formEl;
        });

        const f1 = new File(["1"], "1.txt", { type: "text/plain" });
        ffInst.processFiles([f1]);
        expect(ffInst.files().length).toBe(1);

        formEl.reset();
        expect(ffInst.files().length).toBe(0);
      });

      it("respects defaultPrevented in FileFieldDropzone ondrop", () => {
        let ffInst!: ReturnType<typeof createFileField>;

        const root = setup(() => {
          ffInst = createFileField({ multiple: true });
          return ffInst.Root({}, [
            ffInst.Dropzone({
              ondrop: (e) => {
                e.preventDefault();
              },
            }),
            ffInst.HiddenInput(),
          ]);
        });

        const dropzone = root.querySelector("[data-part='Dropzone']") as HTMLElement;
        const dropFile = new File(["blocked"], "blocked.txt", { type: "text/plain" });
        const dropEvent = new Event("drop", { bubbles: true, cancelable: true });
        Object.defineProperty(dropEvent, "dataTransfer", {
          value: { types: ["Files"], files: [dropFile] },
        });

        dropzone.dispatchEvent(dropEvent);
        expect(ffInst.files().length).toBe(0);
      });

      it("only emits type='button' on button tags for Trigger and ItemDeleteTrigger", () => {
        const sampleFile = new File(["a"], "a.txt", { type: "text/plain" });

        const root = setup(() => {
          const ff = createFileField();
          return ff.Root({}, [
            ff.Trigger({ as: "div" }, "Custom Trigger"),
            ff.ItemList({}, [
              ff.Item({ file: sampleFile }, [ff.ItemDeleteTrigger({ as: "span", file: sampleFile }, "Remove")]),
            ]),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        const del = root.querySelector("[data-part='ItemDeleteTrigger']") as HTMLElement;
        expect(trigger.tagName).toBe("DIV");
        expect(trigger.getAttribute("type")).toBeNull();
        expect(del.tagName).toBe("SPAN");
        expect(del.getAttribute("type")).toBeNull();
      });

      it("does not render <img> for non-image files in ItemPreviewImage and updates alt reactively", () => {
        const createSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
        const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

        const pdfFile = new File(["pdf"], "doc.pdf", { type: "application/pdf" });
        const img1 = new File(["img1"], "one.png", { type: "image/png" });
        const img2 = new File(["img2"], "two.png", { type: "image/png" });
        const fileVal = createValue<File>(pdfFile);

        const root = setup(() => {
          const ff = createFileField();
          return ff.Root({}, [ff.ItemPreviewImage({ file: fileVal })]);
        });

        expect(root.querySelector("img")).toBeNull();
        expect(createSpy).not.toHaveBeenCalled();

        fileVal(img1);
        const imgEl = root.querySelector("img") as HTMLImageElement;
        expect(imgEl).not.toBeNull();
        expect(imgEl.alt).toBe("one.png");

        fileVal(img2);
        expect(imgEl.alt).toBe("two.png");

        createSpy.mockRestore();
        revokeSpy.mockRestore();
      });

      it("hides ErrorMessage when valid and shows + links it when invalid", () => {
        const validation = createValue<"valid" | "invalid" | undefined>(undefined);
        const root = setup(() =>
          FileField({
            label: "Upload",
            validationState: validation,
            errorMessage: "File required",
          }),
        );

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();

        validation("invalid");
        const errEl = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;
        expect(errEl).not.toBeNull();
        expect(errEl.textContent).toBe("File required");
        expect(errEl.getAttribute("data-component")).toBe("FileField");
        expect(rootEl.getAttribute("aria-describedby")).toContain(errEl.id);
      });

      it("throws SeidrError when instance is missing in Item* subcomponents", () => {
        const f = new File(["a"], "a.txt", { type: "text/plain" });
        expect(() => FileFieldItemName({ file: f })).toThrow(SeidrError);
        expect(() => FileFieldItemSize({ file: f })).toThrow(SeidrError);
        expect(() => FileFieldItemPreview({ file: f })).toThrow(SeidrError);
        expect(() => FileFieldItemPreviewImage({ file: f })).toThrow(SeidrError);
        expect(() => FileFieldItemDeleteTrigger({ file: f })).toThrow(SeidrError);
      });
    });
  }
});
