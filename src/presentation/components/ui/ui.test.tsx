import { cleanup, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it } from "vitest";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./form";

afterEach(cleanup);

// Referencia estable: un objeto nuevo en cada render haría que useForm entre en bucle.
const errors = { email: { type: "required", message: "Correo obligatorio" } };

function Example() {
  const form = useForm({
    defaultValues: { email: "" },
    errors,
  });
  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Correo</FormLabel>
            <FormControl>
              <input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </Form>
  );
}

describe("Form", () => {
  it("asocia la etiqueta y el error al campo", async () => {
    render(<Example />);
    const input = screen.getByLabelText("Correo");

    expect(await screen.findByText("Correo obligatorio")).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });
});
