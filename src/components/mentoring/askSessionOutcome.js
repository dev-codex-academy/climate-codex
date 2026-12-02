import Swal from "sweetalert2";

// Asks how a session really went. Resolves to { outcome, actual_minutes? } or null if dismissed.
export const askSessionOutcome = async (row) => {
    const scheduled = row.minutes;
    const { value, isConfirmed } = await Swal.fire({
        title: "How did this session go?",
        html: `
          <div style="text-align:left;font-size:15px;line-height:1.9">
            <p style="margin:0 0 8px">${row.student_name}</p>
            <label style="display:block"><input type="radio" name="oc" value="completed" checked> It took place</label>
            <label style="display:block"><input type="radio" name="oc" value="mentor_no_show"> The mentor did not attend</label>
            <label style="display:block"><input type="radio" name="oc" value="student_no_show"> The student did not attend</label>
            <div id="oc-minutes" style="margin-top:10px">
              <label for="oc-min">Real duration in minutes (scheduled: ${scheduled})</label>
              <input id="oc-min" type="number" min="1" max="240" value="${row.actual_minutes ?? scheduled}" class="swal2-input" style="margin:6px 0 0;width:100%">
            </div>
            <p style="margin:10px 0 0;font-size:13px;color:#667">A mentor no-show gives the hours back to the student.</p>
          </div>`,
        showCancelButton: true,
        confirmButtonText: "Save",
        didOpen: () => {
            const box = Swal.getHtmlContainer();
            const sync = () => {
                const picked = box.querySelector('input[name="oc"]:checked').value;
                box.querySelector("#oc-minutes").style.display = picked === "completed" ? "block" : "none";
            };
            box.querySelectorAll('input[name="oc"]').forEach(el => el.addEventListener("change", sync));
        },
        preConfirm: () => {
            const box = Swal.getHtmlContainer();
            const outcome = box.querySelector('input[name="oc"]:checked').value;
            if (outcome !== "completed") return { outcome };
            const minutes = Number(box.querySelector("#oc-min").value);
            if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) {
                Swal.showValidationMessage("Enter a duration between 1 and 240 minutes.");
                return false;
            }
            return { outcome, actual_minutes: minutes === scheduled ? null : minutes };
        },
    });
    return isConfirmed ? value : null;
};
